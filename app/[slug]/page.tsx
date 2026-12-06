import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectView, RepoBar } from "@/components/project-view";
import { getPublishedProject } from "@/lib/data";
import { getRepoInfo } from "@/lib/github";
import { parseRepo } from "@/lib/schema";
import { coverPath, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublishedProject(slug);
  if (!p) return { title: "Not found" };
  const base = siteUrl();
  const url = `${base}/${p.slug}`;
  const image = p.cover_etag
    ? { url: base + coverPath(p.slug, p.cover_etag), width: 720 }
    : { url: `${base}/og/${p.slug}`, width: 1200, height: 630 };
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: url },
    openGraph: { type: "article", title: p.title, description: p.summary, url, images: [image] },
    twitter: { card: "summary_large_image", title: p.title, description: p.summary, images: [image.url] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublishedProject(slug);
  if (!p) notFound();
  const repo = parseRepo(p.repo_url);
  const info = repo ? await getRepoInfo(repo.owner, repo.repo) : null;
  return (
    <>
      <RepoBar repoUrl={p.repo_url} info={info} />
      <ProjectView project={p} />
    </>
  );
}
