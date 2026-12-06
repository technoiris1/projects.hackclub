import type { MetadataRoute } from "next";
import { getPublishedProjects } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const projects = await getPublishedProjects().catch(() => []);
  return [
    { url: `${base}/`, changeFrequency: "daily" },
    ...projects.map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at })),
  ];
}
