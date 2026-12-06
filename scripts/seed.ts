// Inserts the seed projects through the same functions the API uses, so seeding
// also exercises the write path. Safe to run again: existing slugs are skipped.
import "./env";
import { eq, inArray } from "drizzle-orm";
import { closeDb, getDb } from "@/lib/db";
import { apiKeys, projects } from "@/lib/db/schema";
import { ApiError } from "@/lib/errors";
import { generateKey, hashKey, type Actor } from "@/lib/keys";
import { createProject } from "@/lib/projects";
import { seedProjects } from "./seed-data";

const actor: Actor = { id: null, name: "seed", scopes: ["write", "publish"] };

// A running site caches its pages, so ask it to drop them. Uses a key that exists
// only for this one request.
async function refreshRunningSite(): Promise<void> {
  const base = process.env.SEED_SITE_URL ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  const key = generateKey();
  const name = `seed-temp-${Date.now()}`;
  await getDb().insert(apiKeys).values({ name, hash: hashKey(key), scopes: ["admin"] });
  try {
    const res = await fetch(`${base}/api/revalidate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    });
    console.log(res.ok ? `Refreshed the site at ${base}.` : `The site at ${base} answered ${res.status}; restart it to show the new pages.`);
  } catch {
    console.log(`No site running at ${base}; nothing to refresh.`);
  } finally {
    await getDb().delete(apiKeys).where(eq(apiKeys.name, name));
  }
}

async function main(): Promise<number> {
  const slugs = seedProjects.map((p) => p.slug);
  const existing = new Set((await getDb().select({ slug: projects.slug }).from(projects).where(inArray(projects.slug, slugs))).map((r) => r.slug));
  let added = 0;
  for (const p of seedProjects) {
    if (existing.has(p.slug)) {
      console.log(`skip     ${p.slug} (already there)`);
      continue;
    }
    const created = await createProject(p, actor);
    console.log(`created  ${created.url}`);
    added++;
  }
  if (added > 0) await refreshRunningSite();
  return 0;
}

main()
  .catch((e) => {
    if (e instanceof ApiError) console.error(e.message, JSON.stringify(e.fields ?? {}));
    else console.error(e instanceof Error ? e.message : e);
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exit(code);
  });
