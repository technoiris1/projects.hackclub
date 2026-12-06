import { beforeEach, describe, expect, it } from "vitest";
import { authenticate } from "@/lib/api";
import { getSql } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { createKey, hashKey, listKeys, revokeKey } from "@/lib/keys";
import { makeKey, request, resetDb } from "./helpers";

const statusOf = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    if (e instanceof ApiError) return e.status;
    throw e;
  }
};

describe("api keys", () => {
  beforeEach(resetDb);

  it("creates keys in the hcp_ format and stores only the hash", async () => {
    const { key, info } = await createKey({ name: "agent", scopes: ["write"] });
    expect(key).toMatch(/^hcp_[A-Za-z0-9_-]{43}$/);
    const rows = await getSql()`select * from api_keys where name = 'agent'`;
    expect(rows[0]!.hash).toBe(hashKey(key));
    expect(JSON.stringify(rows[0])).not.toContain(key);
    expect(info).not.toHaveProperty("hash");
  });

  it("good key: 200 and last_used_at is updated", async () => {
    const key = await makeKey("write");
    const actor = await authenticate(request("GET", "/", { key }), "write");
    expect(actor.scopes).toEqual(["write"]);
    expect((await listKeys())[0]!.last_used_at).not.toBeNull();
  });

  it("missing, malformed or unknown key: 401", async () => {
    expect(await statusOf(authenticate(request("GET", "/"), "write"))).toBe(401);
    expect(await statusOf(authenticate(request("GET", "/", { key: "nope" }), "write"))).toBe(401);
    expect(await statusOf(authenticate(request("GET", "/", { key: "hcp_" + "A".repeat(43) }), "write"))).toBe(401);
    expect(await statusOf(authenticate(request("GET", "/", { headers: { Authorization: "Basic abc" } }), "write"))).toBe(401);
  });

  it("revoked key: 401", async () => {
    const { key } = await createKey({ name: "gone", scopes: ["write"] });
    await revokeKey("gone");
    expect(await statusOf(authenticate(request("GET", "/", { key }), "write"))).toBe(401);
  });

  it("wrong scope: 403", async () => {
    const key = await makeKey("write");
    expect(await statusOf(authenticate(request("GET", "/", { key }), "admin"))).toBe(403);
    expect(await statusOf(authenticate(request("GET", "/", { key }), "publish"))).toBe(403);
  });

  it("rejects duplicate names, bad names and bad scopes", async () => {
    await createKey({ name: "dup", scopes: ["write"] });
    expect(await statusOf(createKey({ name: "dup", scopes: ["write"] }))).toBe(409);
    expect(await statusOf(createKey({ name: "Bad Name", scopes: ["write"] }))).toBe(400);
    expect(await statusOf(createKey({ name: "ok", scopes: ["root"] }))).toBe(400);
    expect(await statusOf(createKey({ name: "ok", scopes: [] }))).toBe(400);
    expect(await statusOf(revokeKey("missing"))).toBe(404);
  });
});
