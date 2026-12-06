import { describe, expect, it } from "vitest";
import { createProjectSchema, fieldErrors, parseReel, parseRepo, updateProjectSchema } from "@/lib/schema";
import { sample } from "./helpers";

const errorsFor = (input: unknown, schema: typeof createProjectSchema | typeof updateProjectSchema = createProjectSchema) => {
  const r = schema.safeParse(input);
  return r.success ? {} : fieldErrors(r.error);
};

describe("project schema", () => {
  it("accepts a valid project and fills defaults", () => {
    const r = createProjectSchema.parse(sample({ tags: undefined, reels: undefined }));
    expect(r.cta).toBe("hackclub");
    expect(r.tags).toEqual([]);
    expect(r.reels).toEqual([]);
    expect(r.link_url).toBeNull();
    expect(r.program).toBeNull();
  });

  it.each([
    ["a", "too short"],
    ["Comu", "uppercase"],
    ["my_project", "underscore"],
    ["-comu", "leading dash"],
    ["x".repeat(61), "too long"],
    ["admin", "reserved"],
    ["api", "reserved"],
  ])("rejects slug %s (%s)", (slug) => {
    expect(errorsFor(sample({ slug }))).toHaveProperty("slug");
  });

  it("accepts slugs of 2 and 60 characters", () => {
    expect(errorsFor(sample({ slug: "ab" }))).toEqual({});
    expect(errorsFor(sample({ slug: "a".repeat(60) }))).toEqual({});
  });

  it("names every bad field", () => {
    const e = errorsFor(
      sample({
        title: "x".repeat(81),
        summary: "x".repeat(201),
        maker: "Real Name",
        repo_url: "https://gitlab.com/a/b",
        link_url: "http://insecure.example",
        tags: ["Hardware"],
        reels: ["https://example.com/reel/abc"],
        body_md: "x".repeat(20001),
        posted_at: "2026-02-30",
        cta: "farlands",
      }),
    );
    expect(Object.keys(e).sort()).toEqual(
      ["body_md", "cta", "link_url", "maker", "posted_at", "reels.0", "repo_url", "summary", "tags.0", "title"].sort(),
    );
  });

  it("rejects unknown fields by name", () => {
    expect(errorsFor(sample({ author_name: "x" }))).toEqual({ author_name: ["Unknown field"] });
    expect(errorsFor(sample({ status: "published" }))).toHaveProperty("status");
  });

  it("allows at most 8 unique tags, including ones with spaces", () => {
    expect(errorsFor(sample({ tags: ["reverse engineering", "risc-v"] }))).toEqual({});
    expect(errorsFor(sample({ tags: Array.from({ length: 9 }, (_, i) => `t${i}`) }))).toHaveProperty("tags");
    expect(errorsFor(sample({ tags: ["a", "a"] }))).toHaveProperty("tags");
  });

  it("requires the required fields", () => {
    const e = errorsFor({});
    for (const f of ["slug", "title", "summary", "maker", "repo_url", "body_md", "posted_at"]) expect(e).toHaveProperty(f);
  });

  it("update: partial, slug can't change, needs at least one field", () => {
    expect(errorsFor({ title: "New" }, updateProjectSchema)).toEqual({});
    expect(errorsFor({ slug: "other" }, updateProjectSchema).slug).toEqual(["The slug can't be changed"]);
    expect(errorsFor({}, updateProjectSchema)).toHaveProperty("_");
    expect(errorsFor({ cover: null }, updateProjectSchema)).toEqual({});
  });

  it("validates the cover type", () => {
    expect(errorsFor(sample({ cover: { base64: "aGk=", type: "image/gif" } }))).toHaveProperty("cover.type");
  });
});

describe("url helpers", () => {
  it("parses reel URLs in all three forms", () => {
    expect(parseReel("https://www.instagram.com/reel/Dgg8tCpRRp6/")).toEqual({ kind: "reel", code: "Dgg8tCpRRp6" });
    expect(parseReel("https://instagram.com/reels/Dgg8tCpRRp6")).toEqual({ kind: "reel", code: "Dgg8tCpRRp6" });
    expect(parseReel("https://www.instagram.com/p/Dgg8tCpRRp6/?igsh=abc")).toEqual({ kind: "p", code: "Dgg8tCpRRp6" });
    expect(parseReel("https://evil.example/reel/Dgg8tCpRRp6/")).toBeNull();
  });
  it("parses repo URLs", () => {
    expect(parseRepo("https://github.com/cheyao/comu")).toEqual({ owner: "cheyao", repo: "comu" });
    expect(parseRepo("https://github.com/cheyao")).toBeNull();
  });
});
