import { unstable_cache } from "next/cache";

export type RepoInfo = {
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  license: string | null;
  pushed_at: string | null;
};

async function fetchRepo(owner: string, repo: string): Promise<RepoInfo> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("no token");
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "projects-site",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const d = (await res.json()) as {
    description?: string | null;
    stargazers_count?: number;
    forks_count?: number;
    language?: string | null;
    license?: { spdx_id?: string | null; name?: string | null } | null;
    pushed_at?: string | null;
  };
  const spdx = d.license?.spdx_id;
  return {
    description: d.description ?? null,
    stars: d.stargazers_count ?? 0,
    forks: d.forks_count ?? 0,
    language: d.language ?? null,
    license: spdx && spdx !== "NOASSERTION" ? spdx : (d.license?.name ?? null),
    pushed_at: d.pushed_at ?? null,
  };
}

// Cached for 24 hours. Failures throw, so they are never cached; the caller gets null
// and the page falls back to a plain owner/repo link.
export async function getRepoInfo(owner: string, repo: string): Promise<RepoInfo | null> {
  if (!process.env.GITHUB_TOKEN) return null;
  try {
    return await unstable_cache(() => fetchRepo(owner, repo), ["github-repo", owner.toLowerCase(), repo.toLowerCase()], {
      revalidate: 86400,
    })();
  } catch (e) {
    console.warn(`GitHub header unavailable for ${owner}/${repo}: ${e instanceof Error ? e.message : "error"}`);
    return null;
  }
}

export function compactNumber(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  if (n < 1_000_000) return `${Math.round(n / 1000)}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

export function relativeTime(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [31536000, "year"],
    [2592000, "month"],
    [604800, "week"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [size, name] of units) {
    const v = Math.floor(s / size);
    if (v >= 1) return `${v} ${name}${v === 1 ? "" : "s"} ago`;
  }
  return "just now";
}
