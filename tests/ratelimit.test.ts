import { beforeEach, describe, expect, it } from "vitest";
import * as oneRoute from "@/app/api/projects/[slug]/route";
import * as listRoute from "@/app/api/projects/route";
import { getSql } from "@/lib/db";
import { body, ctx, makeKey, request, resetDb, sample } from "./helpers";

describe("rate limit", () => {
  beforeEach(resetDb);

  it("allows 30 writes per key per hour; the 31st is a 429", async () => {
    const key = await makeKey("write", "publish");
    const slug = ctx({ slug: "test-project" });
    expect((await listRoute.POST(request("POST", "/x", { key, body: sample() }), ctx({}))).status).toBe(201);
    for (let i = 2; i <= 30; i++) {
      const res = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { title: `Edit ${i}` } }), slug);
      expect(res.status, `write ${i}`).toBe(200);
    }
    const res = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { title: "Edit 31" } }), slug);
    expect(res.status).toBe(429);
    expect((await body(res)).error.code).toBe("rate_limited");
    // the rejected write changed nothing
    expect((await body(await oneRoute.GET(request("GET", "/x"), slug))).project.title).toBe("Edit 30");

    // reads are not limited, and other keys are unaffected
    expect((await listRoute.GET(request("GET", "/api/projects"), ctx({}))).status).toBe(200);
    const other = await makeKey("write", "publish");
    expect((await oneRoute.PATCH(request("PATCH", "/x", { key: other, body: { title: "Other key" } }), slug)).status).toBe(200);
  });

  it("a new hour starts a new window", async () => {
    const key = await makeKey("write", "publish");
    await listRoute.POST(request("POST", "/x", { key, body: sample() }), ctx({}));
    await getSql()`update rate_limits set count = 30, window_start = window_start - interval '1 hour'`;
    const res = await oneRoute.PATCH(request("PATCH", "/x", { key, body: { title: "Next hour" } }), ctx({ slug: "test-project" }));
    expect(res.status).toBe(200);
  });
});
