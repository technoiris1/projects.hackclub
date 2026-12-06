// Search logic shared by the server (first render of a linked search) and the browser.
export type Card = {
  slug: string;
  title: string;
  summary: string;
  maker: string;
  program: string | null;
  tags: string[];
  cover: string | null;
};

export function searchWords(q: string): string[] {
  return q.toLowerCase().split(/\s+/).filter(Boolean);
}

// Every word typed must appear somewhere in the project.
export function matchesSearch(card: Card, bodyText: string | undefined, words: string[]): boolean {
  if (words.length === 0) return true;
  const haystack = [card.title, card.summary, card.maker, card.program ?? "", card.tags.join(" "), bodyText ?? ""]
    .join(" ")
    .toLowerCase();
  return words.every((w) => haystack.includes(w));
}

export function tagsInUse(cards: Card[]): string[] {
  const counts = new Map<string, number>();
  for (const c of cards) for (const t of c.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}
