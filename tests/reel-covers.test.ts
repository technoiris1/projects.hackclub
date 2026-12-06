import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as coverRoute from "@/app/covers/[file]/route";
import * as oneRoute from "@/app/api/projects/[slug]/route";
import * as listRoute from "@/app/api/projects/route";
import { fetchReelCoverEtags } from "@/lib/data";
import { refreshReelCovers, thumbnailUrl } from "@/lib/reel-covers";
import { body, ctx, makeKey, png, request, resetDb, sample } from "./helpers";

const file = ctx({ file: "test-project.jpg" });
const slug = ctx({ slug: "test-project" });

// A 9:16 JPEG, like the thumbnails Instagram serves.
const thumbnail = async () =>
  sharp({ create: { width: 540, height: 960, channels: 3, background: "#3050a0" } })
    .jpeg()
    .toBuffer();

const instagramUp = async () =>
  vi.fn(async () => new Response(new Uint8Array(await thumbnail()), { headers: { "Content-Type": "image/jpeg" } }));
const instagramDown = () => vi.fn(async () => new Response("blocked", { status: 429, headers: { "Content-Type": "text/html" } }));

async function publish(overrides: Record<string, unknown> = {}) {
  const key = await makeKey("write", "publish");
  const res = await listRoute.POST(request("POST", "/x", { key, body: sample(overrides) }), ctx({}));
  expect(res.status).toBe(201);
  return key;
}

describe("reel thumbnails as covers", () => {
  beforeEach(resetDb);
  afterEach(() => vi.unstubAllGlobals());

  it("builds Instagram's image link from /reel/, /reels/ and /p/ URLs", () => {
    expect(thumbnailUrl("https://www.instagram.com/reel/DgVgAjhoRh3/")).toBe("https://www.instagram.com/p/DgVgAjhoRh3/media/?size=l");
    expect(thumbnailUrl("https://www.instagram.com/p/DgVgAjhoRh3/")).toBe("https://www.instagram.com/p/DgVgAjhoRh3/media/?size=l");
    expect(thumbnailUrl("https://example.com/not-a-reel")).toBeNull();
  });

  it("stores the first reel's thumbnail and serves it as the cover", async () => {
    await publish();
    const fetchMock = await instagramUp();
    vi.stubGlobal("fetch", fetchMock);

    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(404);
    await refreshReelCovers({ force: true });
    expect(fetchMock).toHaveBeenCalledWith("https://www.instagram.com/p/Cabc123DEF_/media/?size=l", expect.anything());

    const img = await coverRoute.GET(request("GET", "/x"), file);
    expect(img.status).toBe(200);
    expect((await sharp(Buffer.from(await img.arrayBuffer())).metadata()).width).toBe(720);
    expect((await fetchReelCoverEtags()).get("test-project")).toMatch(/^[0-9a-f]{32}$/);

    // Stored once: a second run does not ask Instagram again.
    await refreshReelCovers({ force: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("an uploaded cover wins over the reel thumbnail", async () => {
    const key = await publish();
    vi.stubGlobal("fetch", await instagramUp());
    await refreshReelCovers({ force: true });
    const reelEtag = (await coverRoute.GET(request("GET", "/x"), file)).headers.get("etag");

    await oneRoute.PATCH(request("PATCH", "/x", { key, body: { cover: { base64: await png(), type: "image/png" } } }), slug);
    const uploaded = await coverRoute.GET(request("GET", "/x"), file);
    expect(uploaded.headers.get("etag")).not.toBe(reelEtag);
    expect((await sharp(Buffer.from(await uploaded.arrayBuffer())).metadata()).height).toBe(900);
  });

  it("when Instagram is unreachable: no cover, no retry within the hour, refetched when the reel changes", async () => {
    const key = await publish();
    const down = instagramDown();
    vi.stubGlobal("fetch", down);
    await refreshReelCovers({ force: true });
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(404);
    expect((await fetchReelCoverEtags()).has("test-project")).toBe(false);

    await refreshReelCovers({ force: true });
    expect(down).toHaveBeenCalledTimes(1);

    const up = await instagramUp();
    vi.stubGlobal("fetch", up);
    await oneRoute.PATCH(request("PATCH", "/x", { key, body: { reels: ["https://www.instagram.com/reel/Cxyz789GHI_/"] } }), slug);
    await refreshReelCovers({ force: true });
    expect(up).toHaveBeenCalledWith("https://www.instagram.com/p/Cxyz789GHI_/media/?size=l", expect.anything());
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(200);
  });

  it("drops the thumbnail when the project's reels are removed", async () => {
    const key = await publish();
    vi.stubGlobal("fetch", await instagramUp());
    await refreshReelCovers({ force: true });
    const res = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { reels: [] } }), slug);
    expect((await body(res)).project.reels).toEqual([]);
    await refreshReelCovers({ force: true });
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(404);
  });
});
