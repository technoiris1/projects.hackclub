// Reel thumbnails as card covers. A project with no uploaded cover shows the thumbnail
// of its first reel; with neither, the card shows its letter block.
// Thumbnails are fetched in the background (never while a page waits) and stored in
// reel_covers, so a slow or unreachable Instagram only means the letter block for a while.
import { eq, ne, sql } from "drizzle-orm";
import { encodeCover } from "./covers";
import { getDb } from "./db";
import { reelCovers, projects } from "./db/schema";
import { COVER_MAX_BYTES, parseReel } from "./schema";

const RETRY_FAILED_AFTER_MS = 60 * 60 * 1000;
const MIN_GAP_MS = 30 * 1000;
const MAX_PER_RUN = 6;

// Instagram's public link to a post's image. It redirects to a signed CDN address that expires.
export function thumbnailUrl(reel: string): string | null {
  const r = parseReel(reel);
  return r ? `https://www.instagram.com/p/${r.code}/media/?size=l` : null;
}

export async function downloadThumbnail(reel: string): Promise<{ image: Buffer; etag: string } | null> {
  const url = thumbnailUrl(reel);
  if (!url) return null;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) return null;
    const raw = Buffer.from(await res.arrayBuffer());
    if (raw.length === 0 || raw.length > COVER_MAX_BYTES) return null;
    return await encodeCover(raw);
  } catch {
    return null;
  }
}

let running: Promise<number> | null = null;
let lastStart = 0;

// Fetches the thumbnails that are missing, out of date (the reel changed) or failed over an hour ago.
// Cheap to call on every page view: runs at most once every 30 seconds and never twice at once.
// Returns how many projects it looked at.
export function refreshReelCovers({ force = false } = {}): Promise<number> {
  if (running) return running;
  if (!force && Date.now() - lastStart < MIN_GAP_MS) return Promise.resolve(0);
  lastStart = Date.now();
  running = run().finally(() => {
    running = null;
  });
  return running;
}

async function run(): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({
      id: projects.id,
      reels: projects.reels,
      reelUrl: reelCovers.reel_url,
      hasImage: sql<boolean>`${reelCovers.image} is not null`,
      checkedAt: reelCovers.checked_at,
    })
    .from(projects)
    .leftJoin(reelCovers, eq(reelCovers.project_id, projects.id))
    .where(ne(projects.status, "hidden"));

  const now = Date.now();
  const due: { id: string; reel: string }[] = [];
  for (const r of rows) {
    const reel = r.reels[0];
    if (!reel) {
      if (r.reelUrl) await db.delete(reelCovers).where(eq(reelCovers.project_id, r.id));
      continue;
    }
    const stale = r.reelUrl !== reel;
    const retry = !r.hasImage && (!r.checkedAt || now - r.checkedAt.getTime() > RETRY_FAILED_AFTER_MS);
    if (stale || retry) due.push({ id: r.id, reel });
  }

  for (const { id, reel } of due.slice(0, MAX_PER_RUN)) {
    const got = await downloadThumbnail(reel);
    const values = { reel_url: reel, image: got?.image ?? null, etag: got?.etag ?? null, checked_at: new Date() };
    await db
      .insert(reelCovers)
      .values({ project_id: id, ...values })
      .onConflictDoUpdate({ target: reelCovers.project_id, set: values });
  }
  return Math.min(due.length, MAX_PER_RUN);
}
