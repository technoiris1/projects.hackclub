import { revalidateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as exportRoute from "@/app/api/export/route";
import * as health from "@/app/api/health/route";
import * as keyRoute from "@/app/api/keys/[name]/route";
import * as keysRoute from "@/app/api/keys/route";
import * as publishRoute from "@/app/api/projects/[slug]/publish/route";
import * as oneRoute from "@/app/api/projects/[slug]/route";
import * as listRoute from "@/app/api/projects/route";
import { body, ctx, makeKey, request, resetDb, sample } from "./helpers";

const none = ctx({});
const create = (key: string, overrides = {}) => listRoute.POST(request("POST", "/api/projects", { key, body: sample(overrides) }), none);

describe("projects API", () => {
  beforeEach(async () => {
    await resetDb();
    vi.mocked(revalidateTag).mockClear();
  });

  it("health checks the database", async () => {
    const res = await health.GET();
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true });
  });

  it("POST with a publish key creates a published project, returns its URL and revalidates", async () => {
    const res = await create(await makeKey("write", "publish"));
    expect(res.status).toBe(201);
    const b = await body(res);
    expect(b.url).toBe("https://projects.example.test/test-project");
    expect(b.project.status).toBe("published");
    expect(b.project.cta).toBe("hackclub");
    expect(b.project.cover_url).toBeNull();
    expect(revalidateTag).toHaveBeenCalledWith("projects", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith("project:test-project", { expire: 0 });

    const list = await body(await listRoute.GET(request("GET", "/api/projects"), none));
    expect(list.projects).toHaveLength(1);
    expect(list.projects[0]).not.toHaveProperty("body_md");

    const one = await body(await oneRoute.GET(request("GET", "/api/projects/test-project"), ctx({ slug: "test-project" })));
    expect(one.project.body_md).toContain("How it works");
  });

  it("POST: 401 without a key, 403 without the write scope, 409 for a taken slug", async () => {
    expect((await listRoute.POST(request("POST", "/api/projects", { body: sample() }), none)).status).toBe(401);
    expect((await create(await makeKey("admin"))).status).toBe(403);
    const key = await makeKey("write", "publish");
    expect((await create(key)).status).toBe(201);
    const dup = await create(key);
    expect(dup.status).toBe(409);
    expect((await body(dup)).error.code).toBe("conflict");
  });

  it("POST: 400 names the bad field and unknown fields, and writes nothing", async () => {
    const key = await makeKey("write", "publish");
    const res = await create(key, { maker: "A Real Name", surprise: 1 });
    expect(res.status).toBe(400);
    const b = await body(res);
    expect(b.error.fields).toHaveProperty("maker");
    expect(b.error.fields.surprise).toEqual(["Unknown field"]);
    const bad = await listRoute.POST(request("POST", "/api/projects", { key, body: "{not json" }), none);
    expect(bad.status).toBe(400);
    expect((await body(await listRoute.GET(request("GET", "/api/projects"), none))).projects).toHaveLength(0);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("a write-only key creates a pending project that is invisible until an admin publishes it", async () => {
    const res = await create(await makeKey("write"));
    expect((await body(res)).project.status).toBe("pending");
    expect((await body(await listRoute.GET(request("GET", "/api/projects"), none))).projects).toHaveLength(0);
    const slug = ctx({ slug: "test-project" });
    expect((await oneRoute.GET(request("GET", "/api/projects/test-project"), slug)).status).toBe(404);

    const admin = await makeKey("admin");
    const pending = await body(await listRoute.GET(request("GET", "/api/projects?status=pending", { key: admin }), none));
    expect(pending.projects).toHaveLength(1);
    expect((await oneRoute.GET(request("GET", "/api/projects/test-project", { key: admin }), slug)).status).toBe(200);
    expect((await listRoute.GET(request("GET", "/api/projects?status=all"), none)).status).toBe(401);

    expect((await publishRoute.POST(request("POST", "/x", { key: await makeKey("write") }), slug)).status).toBe(403);
    const pub = await publishRoute.POST(request("POST", "/x", { key: admin }), slug);
    expect(pub.status).toBe(200);
    expect((await body(pub)).project.status).toBe("published");
    expect((await body(await listRoute.GET(request("GET", "/api/projects"), none))).projects).toHaveLength(1);
    expect((await publishRoute.POST(request("POST", "/x", { key: admin }), ctx({ slug: "missing" }))).status).toBe(404);
  });

  it("PATCH updates some fields; slug and unknown fields are rejected", async () => {
    const key = await makeKey("write", "publish");
    await create(key);
    const slug = ctx({ slug: "test-project" });
    const res = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { title: "Renamed", program: "Hack Club Blueprint" } }), slug);
    expect(res.status).toBe(200);
    const b = await body(res);
    expect(b.project.title).toBe("Renamed");
    expect(b.project.program).toBe("Hack Club Blueprint");
    expect(b.project.summary).toBe("A project that exists only in the tests.");
    expect(b.url).toBe("https://projects.example.test/test-project");

    const bad = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { slug: "other" } }), slug);
    expect(bad.status).toBe(400);
    expect((await body(bad)).error.fields).toHaveProperty("slug");
    expect((await oneRoute.PATCH(request("PATCH", "/x", { key, body: { cta: "nope" } }), slug)).status).toBe(400);
    expect((await oneRoute.PATCH(request("PATCH", "/x", { key, body: { title: "x" } }), ctx({ slug: "missing" }))).status).toBe(404);
  });

  it("PATCH: a key without publish can edit pending rows only", async () => {
    const writer = await makeKey("write");
    await create(writer);
    const slug = ctx({ slug: "test-project" });
    expect((await oneRoute.PATCH(request("PATCH", "/x", { key: writer, body: { title: "Still pending" } }), slug)).status).toBe(200);
    await publishRoute.POST(request("POST", "/x", { key: await makeKey("admin") }), slug);
    expect((await oneRoute.PATCH(request("PATCH", "/x", { key: writer, body: { title: "Sneaky" } }), slug)).status).toBe(403);
  });

  it("DELETE hides the project (soft delete) and needs admin", async () => {
    const key = await makeKey("write", "publish");
    await create(key);
    const slug = ctx({ slug: "test-project" });
    expect((await oneRoute.DELETE(request("DELETE", "/x", { key }), slug)).status).toBe(403);
    const admin = await makeKey("admin");
    const res = await oneRoute.DELETE(request("DELETE", "/x", { key: admin }), slug);
    expect((await body(res)).project.status).toBe("hidden");
    expect((await oneRoute.GET(request("GET", "/x"), slug)).status).toBe(404);
    const all = await body(await listRoute.GET(request("GET", "/api/projects?status=all", { key: admin }), none));
    expect(all.projects).toHaveLength(1);
  });

  it("keys: list, create (key shown once), revoke; admin only", async () => {
    const admin = await makeKey("admin");
    expect((await keysRoute.GET(request("GET", "/api/keys", { key: await makeKey("write") }), none)).status).toBe(403);
    const made = await keysRoute.POST(request("POST", "/api/keys", { key: admin, body: { name: "reel-agent", scopes: ["write"] } }), none);
    expect(made.status).toBe(201);
    const newKey = (await body(made)).key as string;
    expect(newKey).toMatch(/^hcp_/);
    expect((await create(newKey)).status).toBe(201);

    const list = await body(await keysRoute.GET(request("GET", "/api/keys", { key: admin }), none));
    expect(JSON.stringify(list)).not.toContain(newKey);
    expect(list.keys.map((k: { name: string }) => k.name)).toContain("reel-agent");

    const revoked = await keyRoute.DELETE(request("DELETE", "/x", { key: admin }), ctx({ name: "reel-agent" }));
    expect((await body(revoked)).key.revoked_at).not.toBeNull();
    expect((await create(newKey, { slug: "another" })).status).toBe(401);
    const bad = await keysRoute.POST(request("POST", "/api/keys", { key: admin, body: { name: "x", scopes: ["root"] } }), none);
    expect(bad.status).toBe(400);
  });

  it("export returns every project with revisions; admin only", async () => {
    const key = await makeKey("write", "publish");
    await create(key);
    await create(key, { slug: "second" });
    expect((await exportRoute.GET(request("GET", "/api/export", { key }), none)).status).toBe(403);
    const res = await exportRoute.GET(request("GET", "/api/export", { key: await makeKey("admin") }), none);
    expect(res.headers.get("content-disposition")).toContain("attachment");
    const b = await body(res);
    expect(b.projects).toHaveLength(2);
    expect(b.projects[0].revisions).toHaveLength(1);
    expect(b.projects[0].body_md).toBeTruthy();
    expect(b.projects[0].cover).toBeNull();
  });
});
