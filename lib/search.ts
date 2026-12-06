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

// The broad categories, shown as filters on the home page and as the label on each card.
// Every other tag is a hidden search word: it is never shown as a filter, but typing it
// in the search finds the project. To add a category, add it here. Nothing else.
export const CATEGORIES = ["hardware", "software", "games", "web", "ai", "robotics", "art", "music"];

export function isCategory(tag: string): boolean {
  return CATEGORIES.includes(tag);
}

export function cardCategory(card: Card): string | null {
  return card.tags.find(isCategory) ?? null;
}

// The categories that at least one project uses, in the order of CATEGORIES.
export function categoriesInUse(cards: Card[]): string[] {
  const used = new Set(cards.flatMap((c) => c.tags));
  return CATEGORIES.filter((c) => used.has(c));
}

// A link to a tag that is not a category (for example an old /?tag=apple) becomes a search for that word.
export function normalizeFilters(q: string, tag: string): { q: string; tag: string } {
  if (!tag || isCategory(tag)) return { q, tag };
  return { q: q || tag, tag: "" };
}
