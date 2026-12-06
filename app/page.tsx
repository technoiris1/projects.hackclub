import type { Metadata } from "next";
import { after } from "next/server";
import Image from "next/image";
import stamp from "@/public/stamp.png";
import { fetchReelCoverEtags, getPublishedProjects, getSearchIndex } from "@/lib/data";
import { refreshReelCovers } from "@/lib/reel-covers";
import { matchesSearch, normalizeFilters, searchWords, type Card } from "@/lib/search";
import { coverPath, INSTAGRAM_URL, SITE_NAME, siteUrl } from "@/lib/site";
import { ThemeToggle } from "@/components/theme-toggle";
import { Browser } from "./browser";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const url = siteUrl();
  return {
    alternates: { canonical: `${url}/` },
    openGraph: {
      title: "Teenagers making cool stuff",
      description: `Every project from the ${SITE_NAME} reels, with the full story behind each one.`,
      url: `${url}/`,
      images: [{ url: `${url}/og.png`, width: 1200, height: 630 }],
    },
  };
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { q, tag } = normalizeFilters(first(sp.q).slice(0, 200), first(sp.tag).slice(0, 40));

  let cards: Card[] = [];
  let failed = false;
  let initialMatches: string[] | null = null;
  try {
    const [projects, reelEtags] = await Promise.all([getPublishedProjects(), fetchReelCoverEtags()]);
    cards = projects.map((p) => ({
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      maker: p.maker,
      program: p.program,
      tags: p.tags,
      // an uploaded cover first, then the reel's thumbnail; with neither the card shows its letter
      cover: p.cover_etag ? coverPath(p.slug, p.cover_etag) : reelEtags.has(p.slug) ? coverPath(p.slug, reelEtags.get(p.slug)) : null,
    }));
    // A linked search (?q=) is answered on the server, body text included, so the
    // first paint is already right; the browser takes over from there.
    const words = searchWords(q);
    if (words.length > 0) {
      const index = await getSearchIndex();
      initialMatches = cards.filter((c) => matchesSearch(c, index[c.slug], words)).map((c) => c.slug);
    }
    // After the page is sent: fetch any reel thumbnails that are missing.
    after(() => refreshReelCovers().catch((e) => console.error("Reel covers:", e instanceof Error ? e.message : "error")));
  } catch (e) {
    failed = true;
    console.error("Home: could not load projects:", e instanceof Error ? e.message : "error");
  }

  return (
    <>
      <main className="home">
        <ThemeToggle className="home-toggle" />
        <header className="hero">
          <Image className="hero-stamp" src={stamp} alt={`${SITE_NAME} logo`} width={223} height={223} sizes="(max-width: 600px) 140px, 223px" priority />
          <h1 className="headline">
            Teenagers making <em className="accent">cool stuff</em>
          </h1>
          <p className="lede">
            Every project from the{" "}
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener">
              {SITE_NAME}
            </a>{" "}
            reels, with the full story behind each one.
          </p>
        </header>
        {failed ? (
          <div className="empty">
            <h2>The projects can&apos;t be loaded right now.</h2>
            <p>Please try again in a minute.</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="empty">
            <h2>The first projects are on their way.</h2>
            <p>
              Each reel gets a page here with the full story. Until then, the reels are on{" "}
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener">
                Instagram
              </a>
              .
            </p>
          </div>
        ) : (
          <Browser cards={cards} initialQ={q} initialTag={tag} initialMatches={initialMatches} />
        )}
      </main>
    </>
  );
}
