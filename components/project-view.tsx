import Link from "next/link";
import { getCta } from "@/lib/ctas";
import { compactNumber, relativeTime, type RepoInfo } from "@/lib/github";
import { parseReel, parseRepo } from "@/lib/schema";
import { IconArrowLeft, IconCode, IconExternal, IconPlay } from "./icons";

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

// The GitHub repo header at the very top of a project page. With live data it is a row of
// stat tiles; without (no token, or the API failed) it is just the owner/repo link.
export function RepoBar({ repoUrl, info }: { repoUrl: string; info: RepoInfo | null }) {
  const repo = parseRepo(repoUrl);
  const name = repo ? `${repo.owner}/${repo.repo}` : repoUrl.replace("https://github.com/", "");
  const tiles: { label: string; value: string }[] = [];
  if (info) {
    tiles.push({ label: "Stars", value: compactNumber(info.stars) });
    tiles.push({ label: "Forks", value: compactNumber(info.forks) });
    if (info.language) tiles.push({ label: "Language", value: info.language });
    if (info.license) tiles.push({ label: "Licence", value: info.license });
    if (info.pushed_at) tiles.push({ label: "Updated", value: relativeTime(info.pushed_at) });
  }
  return (
    <section className="repo" aria-label="GitHub repository">
      <div className="repo-line">
        <a href={repoUrl} className="repo-name" rel="noopener">
          {name}
        </a>
        {info?.description && <span className="repo-desc">{info.description}</span>}
      </div>
      {tiles.length > 0 && (
        <div className="tiles tiles-repo">
          {tiles.map((t) => (
            <div key={t.label} className="card tile tile-small">
              <div className="tile-label">{t.label}</div>
              <div className="tile-value">{t.value}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// The whole project page below the repo header. Used by the public page and the admin preview.
export function ProjectView({ project: p }: { project: ViewProject }) {
  const reel = p.reels[0] ? parseReel(p.reels[0]) : null;
  const cta = getCta(p.cta);
  return (
    <>
      <main className={reel ? "project has-reel" : "project"}>
        <div className="project-head">
          <Link href="/" className="back">
            <IconArrowLeft width={15} height={15} />
            All projects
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
          <div className="actions">
            <a className="btn-primary" href={p.repo_url} rel="noopener">
              <IconCode width={16} height={16} />
              Code on GitHub
            </a>
            {p.link_url && (
              <a className="btn-secondary" href={p.link_url} rel="noopener">
                <IconExternal width={15} height={15} />
                Try it
              </a>
            )}
            {p.reels.map((url, i) => (
              <a key={url} className="btn-secondary" href={url} rel="noopener">
                <IconPlay width={15} height={15} />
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
          <div className="card story">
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
        </div>
      </main>
      <section className="cta">
        <div>
          <h2>{cta.title}</h2>
          <p>{cta.body}</p>
        </div>
        <a className="btn-white" href={cta.href} rel="noopener">
          {cta.button}
        </a>
      </section>
    </>
  );
}
