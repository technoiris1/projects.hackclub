import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import * as coverRoute from "@/app/covers/[file]/route";
import * as oneRoute from "@/app/api/projects/[slug]/route";
import * as listRoute from "@/app/api/projects/route";
import { processCover } from "@/lib/covers";
import { body, ctx, makeKey, noisyJpeg, png, request, resetDb, sample } from "./helpers";

const file = ctx({ file: "test-project.jpg" });

describe("covers", () => {
  beforeEach(resetDb);

  it("resizes a png to a 720 px wide JPEG under 300 KB", async () => {
    const { image, etag } = await processCover({ base64: await png(1200, 1500), type: "image/png" });
    const meta = await sharp(image).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.width).toBe(720);
    expect(meta.height).toBe(900);
    expect(image.length).toBeLessThanOrEqual(300 * 1024);
    expect(etag).toMatch(/^[0-9a-f]{32}$/);
  });

  it("lowers quality until a detailed image fits in 300 KB", async () => {
    const { image } = await processCover({ base64: await noisyJpeg(), type: "image/jpeg" });
    expect((await sharp(image).metadata()).width).toBe(720);
    expect(image.length).toBeLessThanOrEqual(300 * 1024);
  });

  it("accepts webp; rejects wrong types, non-images and files over 2 MB", async () => {
    const webp = (await sharp({ create: { width: 800, height: 1000, channels: 3, background: "#ec3750" } }).webp().toBuffer()).toString("base64");
    expect((await processCover({ base64: webp, type: "image/webp" })).image.length).toBeGreaterThan(0);
    await expect(processCover({ base64: webp, type: "image/png" })).rejects.toMatchObject({ status: 400 });
    await expect(processCover({ base64: "bm90IGFuIGltYWdl", type: "image/png" })).rejects.toMatchObject({ status: 400 });
    const big = Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64");
    await expect(processCover({ base64: big, type: "image/png" })).rejects.toMatchObject({ status: 400 });
  });

  it("uploads with a project and serves it at /covers/<slug>.jpg with cache headers and an etag", async () => {
    const key = await makeKey("write", "publish");
    expect((await coverRoute.GET(request("GET", "/covers/test-project.jpg"), file)).status).toBe(404);
    const res = await listRoute.POST(
      request("POST", "/x", { key, body: sample({ cover: { base64: await png(), type: "image/png" } }) }),
      ctx({}),
    );
    expect(res.status).toBe(201);
    expect((await body(res)).project.cover_url).toMatch(/^https:\/\/projects\.example\.test\/covers\/test-project\.jpg\?v=/);

    const img = await coverRoute.GET(request("GET", "/covers/test-project.jpg"), file);
    expect(img.status).toBe(200);
    expect(img.headers.get("content-type")).toBe("image/jpeg");
    expect(img.headers.get("cache-control")).toBe("public, max-age=86400");
    const etag = img.headers.get("etag")!;
    expect(etag).toBeTruthy();
    expect((await sharp(Buffer.from(await img.arrayBuffer())).metadata()).width).toBe(720);

    const cached = await coverRoute.GET(request("GET", "/x", { headers: { "If-None-Match": etag } }), file);
    expect(cached.status).toBe(304);
  });

  it("PATCH replaces and removes the cover; a bad cover is a 400 naming the field", async () => {
    const key = await makeKey("write", "publish");
    const slug = ctx({ slug: "test-project" });
    await listRoute.POST(request("POST", "/x", { key, body: sample() }), ctx({}));
    const bad = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { cover: { base64: "bm90IGFuIGltYWdl", type: "image/png" } } }), slug);
    expect(bad.status).toBe(400);
    expect((await body(bad)).error.fields).toHaveProperty("cover");

    await oneRoute.PATCH(request("PATCH", "/x", { key, body: { cover: { base64: await png(), type: "image/png" } } }), slug);
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(200);
    const removed = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { cover: null } }), slug);
    expect((await body(removed)).project.cover_url).toBeNull();
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(404);
  });

  it("does not serve covers of unpublished projects, or other file names", async () => {
    const key = await makeKey("write");
    await listRoute.POST(request("POST", "/x", { key, body: sample({ cover: { base64: await png(), type: "image/png" } }) }), ctx({}));
    expect((await coverRoute.GET(request("GET", "/x"), file)).status).toBe(404);
    expect((await coverRoute.GET(request("GET", "/x"), ctx({ file: "test-project.png" }))).status).toBe(404);
  });
});
