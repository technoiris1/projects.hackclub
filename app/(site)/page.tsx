import type { Metadata } from "next";
import { getPublishedProjects, getSearchIndex } from "@/lib/data";
import { matchesSearch, searchWords, type Card } from "@/lib/search";
import { coverPath, INSTAGRAM_URL, SITE_NAME, siteUrl } from "@/lib/site";
import { Browser } from "./browser";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const url = siteUrl();
  return {
    alternates: { canonical: `${url}/` },
    openGraph: {
      title: "Things teenagers built",
      description: `Every project from the ${SITE_NAME} reels, with the full story behind each one.`,
      url: `${url}/`,
      images: [{ url: `${url}/og.png`, width: 1200, height: 630 }],
    },
  };
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = first(sp.q).slice(0, 200);
  const tag = first(sp.tag).slice(0, 40);

  let cards: Card[] = [];
  let failed = false;
  let initialMatches: string[] | null = null;
  let newest: { date: string; title: string } | null = null;
  try {
    const projects = await getPublishedProjects();
    cards = projects.map((p) => ({
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      maker: p.maker,
      program: p.program,
      tags: p.tags,
      cover: p.cover_etag ? coverPath(p.slug, p.cover_etag) : null,
    }));
    if (projects[0]) newest = { date: shortDate(projects[0].posted_at), title: projects[0].title };
    // A linked search (?q=) is answered on the server, body text included, so the
    // first paint is already right; the browser takes over from there.
    const words = searchWords(q);
    if (words.length > 0) {
      const index = await getSearchIndex();
      initialMatches = cards.filter((c) => matchesSearch(c, index[c.slug], words)).map((c) => c.slug);
    }
  } catch (e) {
    failed = true;
    console.error("Home: could not load projects:", e instanceof Error ? e.message : "error");
  }

  const makers = new Set(cards.map((c) => c.maker.toLowerCase())).size;

  return (
    <main>
      <div className="page-head">
        <h1>Things teenagers built.</h1>
        <p className="lede">
          Every project from the{" "}
          <a href={INSTAGRAM_URL} rel="noopener">
            {SITE_NAME}
          </a>{" "}
          reels, with the full story behind each one.
        </p>
      </div>
      {failed ? (
        <div className="card empty">
          <h2>The projects can&apos;t be loaded right now.</h2>
          <p>Please try again in a minute.</p>
        </div>
      ) : cards.length === 0 ? (
        <div className="card empty">
          <h2>The first projects are on their way.</h2>
          <p>
            Each reel gets a page here with the full story. Until then, the reels are on{" "}
            <a href={INSTAGRAM_URL} rel="noopener">
              Instagram
            </a>
            .
          </p>
        </div>
      ) : (
        <>
          <div className="tiles tiles-3">
            <div className="card tile">
              <div className="tile-label">Projects</div>
              <div className="tile-value">{cards.length}</div>
              <div className="tile-hint">from the reels</div>
            </div>
            <div className="card tile">
              <div className="tile-label">Makers</div>
              <div className="tile-value">{makers}</div>
              <div className="tile-hint">in Hack Club</div>
            </div>
            <div className="card tile">
              <div className="tile-label">Newest reel</div>
              <div className="tile-value">{newest?.date}</div>
              <div className="tile-hint">{newest?.title}</div>
            </div>
          </div>
          <Browser cards={cards} initialQ={q} initialTag={tag} initialMatches={initialMatches} />
        </>
      )}
    </main>
  );
}
