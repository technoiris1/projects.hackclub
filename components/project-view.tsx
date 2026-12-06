import Link from "next/link";
import { getCta } from "@/lib/ctas";
import { compactNumber, relativeTime, type RepoInfo } from "@/lib/github";
import { parseReel, parseRepo } from "@/lib/schema";

export type ViewProject = {
  title: string;
  summary: string;
  maker: string;
  repo_url: string;
  link_url: string | null;
  program: string | null;
  tags: string[];
  reels: string[];
  body_html: string;
  cta: string;
};

export function RepoBar({ repoUrl, info }: { repoUrl: string; info: RepoInfo | null }) {
  const repo = parseRepo(repoUrl);
  const name = repo ? `${repo.owner}/${repo.repo}` : repoUrl.replace("https://github.com/", "");
  const facts: string[] = [];
  if (info) {
    facts.push(`${compactNumber(info.stars)} ${info.stars === 1 ? "star" : "stars"}`);
    facts.push(`${compactNumber(info.forks)} ${info.forks === 1 ? "fork" : "forks"}`);
    if (info.language) facts.push(info.language);
    if (info.license) facts.push(info.license);
    if (info.pushed_at) facts.push(`updated ${relativeTime(info.pushed_at)}`);
  }
  return (
    <div className="repo-bar">
      <div className="repo-bar-inner">
        <a href={repoUrl} className="repo-name" rel="noopener">
          {name}
        </a>
        {info?.description && <span className="repo-desc">{info.description}</span>}
        {facts.length > 0 && (
          <ul className="repo-facts">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// The whole project page below the repo bar. Used by the public page and the admin preview.
export function ProjectView({ project: p }: { project: ViewProject }) {
  const reel = p.reels[0] ? parseReel(p.reels[0]) : null;
  const cta = getCta(p.cta);
  return (
    <>
      <main className={reel ? "project has-reel" : "project"}>
        <div className="project-head">
          <Link href="/" className="back">
            ← All projects
          </Link>
          <h1>{p.title}</h1>
          <p className="project-summary">{p.summary}</p>
          <p className="byline">
            Built by{" "}
            <a href={`https://github.com/${p.maker}`} rel="noopener">
              @{p.maker}
            </a>
            {p.program ? ` for ${p.program}` : ""}
          </p>
          <div className="pills">
            <a className="pill pill-primary" href={p.repo_url} rel="noopener">
              Code on GitHub
            </a>
            {p.link_url && (
              <a className="pill" href={p.link_url} rel="noopener">
                Try it
              </a>
            )}
            {p.reels.map((url, i) => (
              <a key={url} className="pill" href={url} rel="noopener">
                {p.reels.length === 1 ? "Watch the reel" : `Reel ${i + 1}`}
              </a>
            ))}
          </div>
        </div>
        {reel && (
          <aside className="reel">
            <iframe
              src={`https://www.instagram.com/${reel.kind}/${reel.code}/embed/`}
              title={`Instagram reel about ${p.title}`}
              loading="lazy"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              scrolling="no"
            />
          </aside>
        )}
        <div className="project-body">
          <article className="prose" dangerouslySetInnerHTML={{ __html: p.body_html }} />
          {p.tags.length > 0 && (
            <ul className="tag-links">
              {p.tags.map((t) => (
                <li key={t}>
                  <Link href={`/?tag=${encodeURIComponent(t)}`}>#{t}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <section className="cta">
        <div className="cta-inner">
          <h2>{cta.title}</h2>
          <p>{cta.body}</p>
          <a className="pill pill-white" href={cta.href} rel="noopener">
            {cta.button}
          </a>
        </div>
      </section>
    </>
  );
}
