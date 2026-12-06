import { beforeEach, describe, expect, it } from "vitest";
import * as restoreRoute from "@/app/api/projects/[slug]/restore/[rev]/route";
import * as revisionsRoute from "@/app/api/projects/[slug]/revisions/route";
import * as oneRoute from "@/app/api/projects/[slug]/route";
import * as listRoute from "@/app/api/projects/route";
import { getSql } from "@/lib/db";
import { body, ctx, makeKey, request, resetDb, sample } from "./helpers";

const slug = ctx({ slug: "test-project" });
const patch = (key: string, changes: unknown) => oneRoute.PATCH(request("PATCH", "/x", { key, body: changes }), slug);
const revisions = async (key: string) => (await body(await revisionsRoute.GET(request("GET", "/x", { key }), slug))).revisions;
const restore = (key: string, rev: string) => restoreRoute.POST(request("POST", "/x", { key }), ctx({ slug: "test-project", rev }));

describe("revisions and restore", () => {
  let writer: string;
  let admin: string;
  beforeEach(async () => {
    await resetDb();
    writer = await makeKey("write", "publish");
    admin = await makeKey("admin");
    await listRoute.POST(request("POST", "/x", { key: writer, body: sample() }), ctx({}));
  });

  it("every change appends a revision holding the row before the change", async () => {
    await patch(writer, { title: "Second title" });
    await patch(writer, { title: "Third title" });
    const revs = await revisions(admin);
    expect(revs.map((r: { revision: number }) => r.revision)).toEqual([3, 2, 1]);
    expect(revs.map((r: { action: string }) => r.action)).toEqual(["update", "update", "create"]);
    expect(revs[0].snapshot.title).toBe("Second title");
    expect(revs[1].snapshot.title).toBe("Test Project");
    expect(revs[0].key_name).toMatch(/^test-/);
    expect(revs[0].snapshot).not.toHaveProperty("image");
  });

  it("the revision list needs admin", async () => {
    expect((await revisionsRoute.GET(request("GET", "/x", { key: writer }), slug)).status).toBe(403);
    expect((await revisionsRoute.GET(request("GET", "/x"), slug)).status).toBe(401);
  });

  it("restore brings back an earlier state and is itself a revision", async () => {
    await patch(writer, { title: "Broken", body_md: "oops", tags: [] });
    const res = await restore(admin, "2"); // revision 2 = the row before that edit
    expect(res.status).toBe(200);
    const b = await body(res);
    expect(b.project.title).toBe("Test Project");
    expect(b.project.tags).toEqual(["hardware", "risc-v"]);
    expect(b.project.body_md).toContain("How it works");

    const revs = await revisions(admin);
    expect(revs[0].action).toBe("restore");
    expect(revs[0].snapshot.title).toBe("Broken");
    // ...so the restore can be undone too
    expect((await body(await restore(admin, String(revs[0].revision)))).project.title).toBe("Broken");
  });

  it("restoring the hide revision un-hides a project", async () => {
    await oneRoute.DELETE(request("DELETE", "/x", { key: admin }), slug);
    expect((await oneRoute.GET(request("GET", "/x"), slug)).status).toBe(404);
    const hide = (await revisions(admin))[0];
    expect(hide.action).toBe("hide");
    expect((await body(await restore(admin, String(hide.revision)))).project.status).toBe("published");
    expect((await oneRoute.GET(request("GET", "/x"), slug)).status).toBe(200);
  });

  it("restore: 404 for unknown revisions, 403 without admin", async () => {
    expect((await restore(admin, "99")).status).toBe(404);
    expect((await restore(admin, "abc")).status).toBe(404);
    expect((await restore(writer, "1")).status).toBe(403);
  });

  it("a failed write leaves no revision behind (one transaction)", async () => {
    const before = (await revisions(admin)).length;
    expect((await patch(writer, { cover: { base64: "bm90IGFuIGltYWdl", type: "image/png" } })).status).toBe(400);
    expect((await revisions(admin)).length).toBe(before);
  });

  it("the revisions table is append-only in the database", async () => {
    await expect(getSql()`update project_revisions set action = 'update'`).rejects.toThrow(/append-only/);
    await expect(getSql()`delete from project_revisions`).rejects.toThrow(/append-only/);
  });
});
