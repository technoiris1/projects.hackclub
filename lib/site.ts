export const SITE_NAME = "projects.hackclub";
export const INSTAGRAM_URL = "https://www.instagram.com/projects.hackclub/";
export const YOUTUBE_URL = "https://www.youtube.com/@projects.hackclub";
export const FOOTER_TEXT =
  "Every project here was built by a teenager in Hack Club. Videos are made with AI assistance; the projects are entirely theirs.";

// Read at request time so the same image works in every environment.
export function siteUrl(): string {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function pageUrl(slug: string): string {
  return `${siteUrl()}/${slug}`;
}

export function coverPath(slug: string, etag?: string | null): string {
  return `/covers/${slug}.jpg${etag ? `?v=${etag.slice(0, 8)}` : ""}`;
}
