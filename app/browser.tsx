"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardCategory, categoriesInUse, matchesSearch, normalizeFilters, searchWords, type Card } from "@/lib/search";

type Props = { cards: Card[]; initialQ: string; initialTag: string; initialMatches: string[] | null };

const queryString = (q: string, tag: string) => {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (tag) p.set("tag", tag);
  return p.toString();
};

export function Browser({ cards, initialQ, initialTag, initialMatches }: Props) {
  const [q, setQ] = useState(initialQ);
  const [tag, setTag] = useState(initialTag);
  const [bodies, setBodies] = useState<Record<string, string> | null>(null);
  const loading = useRef(false);

  // The body text of every project is only fetched once someone actually searches.
  const loadBodies = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    fetch("/search.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("search index"))))
      .then((data: Record<string, string>) => setBodies(data))
      .catch(() => {
        loading.current = false;
      });
  }, []);

  useEffect(() => {
    if (initialQ) loadBodies();
  }, [initialQ, loadBodies]);

  // The URL always mirrors the filters (so a search can be linked and survives a reload)
  // without a server round trip. `written` remembers what we put there ourselves, to tell
  // our own updates apart from real navigation such as the home link or the back button.
  const params = useSearchParams();
  const written = useRef<{ latest: string; all: Set<string> }>({ latest: queryString(initialQ, initialTag), all: new Set() });
  const urlQ = params.get("q") ?? "";
  const urlTag = params.get("tag") ?? "";
  useEffect(() => {
    const current = queryString(urlQ, urlTag);
    const w = written.current;
    if (current === w.latest) {
      w.all.clear();
      return;
    }
    if (w.all.has(current)) return;
    w.latest = current;
    w.all.clear();
    const next = normalizeFilters(urlQ, urlTag);
    setQ(next.q);
    setTag(next.tag);
  }, [urlQ, urlTag]);

  const update = (nextQ: string, nextTag: string) => {
    setQ(nextQ);
    setTag(nextTag);
    const qs = queryString(nextQ, nextTag);
    written.current.latest = qs;
    written.current.all.add(qs);
    window.history.replaceState(null, "", qs ? `/?${qs}` : "/");
  };

  const tags = useMemo(() => categoriesInUse(cards), [cards]);
  const visible = useMemo(() => {
    const words = searchWords(q);
    const serverAnswer = !bodies && initialMatches && q === initialQ ? new Set(initialMatches) : null;
    return cards.filter(
      (c) => (!tag || c.tags.includes(tag)) && (serverAnswer ? serverAnswer.has(c.slug) : matchesSearch(c, bodies?.[c.slug], words)),
    );
  }, [cards, q, tag, bodies, initialMatches, initialQ]);

  return (
    <>
      <div className="search">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            loadBodies();
            update(e.target.value, tag);
          }}
          onFocus={loadBodies}
          placeholder={`Search ${cards.length} project${cards.length === 1 ? "" : "s"}…`}
          aria-label="Search projects"
          autoComplete="off"
          enterKeyHint="search"
        />
      </div>
      {tags.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by category">
          <button type="button" className="chip" aria-pressed={!tag} onClick={() => update(q, "")}>
            All
          </button>
          {tags.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={tag === t} onClick={() => update(q, tag === t ? "" : t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      {visible.length === 0 ? (
        <div className="empty">
          <h2>Nothing matches that yet.</h2>
          <p>Try fewer words or a different category.</p>
          <button type="button" className="pill" onClick={() => update("", "")}>
            Show all projects
          </button>
        </div>
      ) : (
        <>
          <p className="count" aria-live="polite">
            {visible.length === cards.length ? `${cards.length} ${cards.length === 1 ? "story" : "stories"}` : `${visible.length} of ${cards.length} stories`}
          </p>
          <ul className="grid">
          {visible.map((c) => (
            <li key={c.slug}>
              <Link href={`/${c.slug}`} className="card">
                <Cover src={c.cover} title={c.title} />
                <div className="card-text">
                  {cardCategory(c) && <span className="card-tag">{cardCategory(c)}</span>}
                  <h2>{c.title}</h2>
                  <p>{c.summary}</p>
                  <p className="card-meta">
                    @{c.maker}
                    {c.program ? ` · ${c.program}` : ""}
                  </p>
                </div>
              </Link>
            </li>
          ))}
          </ul>
        </>
      )}
    </>
  );
}

// The cover image, or the title's first letter on a block of colour when there is no image
// or it fails to load. An error before hydration is caught by checking the image on mount.
function Cover({ src, title }: { src: string | null; title: string }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="card-cover card-cover-fallback" aria-hidden="true">
        <span>{[...title][0]}</span>
      </div>
    );
  }
  return (
    <div className="card-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- covers are already resized by the server */}
      <img ref={img} src={src} alt="" width={720} height={1280} loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </div>
  );
}
