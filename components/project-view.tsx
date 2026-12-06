import Link from "next/link";
import { getCta } from "@/lib/ctas";
import { compactNumber, relativeTime, type RepoInfo } from "@/lib/github";
import { parseReel, parseRepo } from "@/lib/schema";
import { isCategory } from "@/lib/search";
import { CtaCollage } from "./cta-collage";
import { SiteHeader } from "./site-header";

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

// Minutes to read the story, at 250 words a minute.
function readingMinutes(html: string): number {
  const words = html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 250));
}

// Links in the story that leave the site open in a new tab. The HTML is already sanitised,
// so every link is written as <a href="...">.
function externalLinksInNewTab(html: string): string {
  return html.replace(/<a href="(https?:\/\/[^"]*)"/g, '<a href="$1" target="_blank" rel="noopener"');
}

function RepoBar({ repoUrl, info }: { repoUrl: string; info: RepoInfo | null }) {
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
        <a href={repoUrl} className="repo-name" target="_blank" rel="noopener">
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

// The whole project page. Used by the public page and the admin preview.
export function ProjectView({ project: p, repoInfo }: { project: ViewProject; repoInfo: RepoInfo | null }) {
  const reel = p.reels[0] ? parseReel(p.reels[0]) : null;
  const cta = getCta(p.cta);
  return (
    <>
      <SiteHeader />
      <main className={reel ? "project has-reel" : "project"}>
        <div className="project-head">
          <h1>{p.title}</h1>
          <p className="project-summary">{p.summary}</p>
          <p className="byline">
            Built by{" "}
            <a href={`https://github.com/${p.maker}`} target="_blank" rel="noopener">
              @{p.maker}
            </a>
            {p.program ? ` for ${p.program}` : ""}
            <span className="sep" aria-hidden="true">
              ·
            </span>
            {readingMinutes(p.body_html)} min read
          </p>
          <div className="pills">
            <a className="pill pill-primary" href={p.repo_url} target="_blank" rel="noopener">
              Code on GitHub
            </a>
            {p.link_url && (
              <a className="pill" href={p.link_url} target="_blank" rel="noopener">
                Try it
              </a>
            )}
            {p.reels.map((url, i) => (
              <a key={url} className="pill" href={url} target="_blank" rel="noopener">
                {p.reels.length === 1 ? "Watch the reel" : `Reel ${i + 1}`}
              </a>
            ))}
          </div>
          <RepoBar repoUrl={p.repo_url} info={repoInfo} />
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
          <article className="prose" dangerouslySetInnerHTML={{ __html: externalLinksInNewTab(p.body_html) }} />
          {p.tags.length > 0 && (
            <ul className="tag-links">
              {p.tags.map((t) => (
                <li key={t}>
                  <Link href={`/?${isCategory(t) ? "tag" : "q"}=${encodeURIComponent(t)}`}>#{t}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <section className="cta">
        <div className="cta-inner">
          <div className="cta-text">
            <a className="cta-logo" href="https://hackclub.com/" target="_blank" rel="noopener" aria-label="Hack Club">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static svg */}
              <img src="/cta/hack-club-flag.svg" alt="" width={144} height={51} />
            </a>
            <h2>{cta.title}</h2>
            <p>{cta.body}</p>
            {cta.reward && (
              <p className="cta-reward">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="8" width="18" height="13" rx="2" />
                  <path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8Zm0 0c2-4 6-4 6-1.5S15 8 12 8Z" />
                </svg>
                {cta.reward}
              </p>
            )}
            <a className="pill pill-red" href={cta.href} target="_blank" rel="noopener">
              {cta.button}
            </a>
          </div>
          <CtaCollage />
        </div>
      </section>
    </>
  );
}
