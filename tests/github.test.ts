import { afterEach, describe, expect, it, vi } from "vitest";
import { compactNumber, getRepoInfo, relativeTime } from "@/lib/github";

describe("GitHub repo header", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GITHUB_TOKEN;
  });

  it("returns null without a token and never calls GitHub", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getRepoInfo("cheyao", "comu")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads stars, forks, language, licence and last push", async () => {
    process.env.GITHUB_TOKEN = "test-token";
    const fetchMock = vi.fn(async () =>
      Response.json({
        description: "A tiny computer",
        stargazers_count: 1234,
        forks_count: 56,
        language: "C",
        license: { spdx_id: "MIT", name: "MIT License" },
        pushed_at: "2026-12-01T00:00:00Z",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await getRepoInfo("cheyao", "comu")).toEqual({
      description: "A tiny computer",
      stars: 1234,
      forks: 56,
      language: "C",
      license: "MIT",
      pushed_at: "2026-12-01T00:00:00Z",
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/repos/cheyao/comu");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });

  it("returns null when the API fails, instead of throwing", async () => {
    process.env.GITHUB_TOKEN = "test-token";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("rate limited", { status: 403 })));
    expect(await getRepoInfo("cheyao", "comu")).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("network down"))));
    expect(await getRepoInfo("cheyao", "comu")).toBeNull();
    expect(JSON.stringify(warn.mock.calls)).not.toContain("test-token");
    warn.mockRestore();
  });

  it("formats numbers and relative times", () => {
    expect(compactNumber(999)).toBe("999");
    expect(compactNumber(5600)).toBe("5.6k");
    expect(compactNumber(31000)).toBe("31k");
    const now = Date.parse("2026-12-06T00:00:00Z");
    expect(relativeTime("2026-12-05T22:00:00Z", now)).toBe("2 hours ago");
    expect(relativeTime("2026-12-03T00:00:00Z", now)).toBe("3 days ago");
    expect(relativeTime("2025-11-01T00:00:00Z", now)).toBe("1 year ago");
  });
});
