// The read path. Pages read through the cached functions; every write clears their tags.
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { getDb } from "./db";
import { covers, projectRevisions, projects, reelCovers } from "./db/schema";
import { markdownToText, renderMarkdown } from "./markdown";
import { serializeProject, type Project } from "./projects";
import { SLUG_RE, type Status } from "./schema";

export const TAG_PROJECTS = "projects";
export const projectTag = (slug: string) => `project:${slug}`;

export type ProjectPage = Project & { body_md: string; body_html: string; cover_etag: string | null };

const withCover = () =>
  getDb()
    .select({ row: projects, etag: covers.etag })
    .from(projects)
    .leftJoin(covers, eq(covers.project_id, projects.id));

export async function fetchProjects(status: Status | "all" = "published"): Promise<(Project & { cover_etag: string | null })[]> {
  const q = withCover();
  const rows = await (status === "all" ? q : q.where(eq(projects.status, status))).orderBy(
    desc(projects.posted_at),
    desc(projects.created_at),
  );
  return rows.map((r) => ({ ...serializeProject(r.row, r.etag, false), cover_etag: r.etag }));
}

export async function fetchProject(slug: string, anyStatus = false): Promise<ProjectPage | null> {
  if (!SLUG_RE.test(slug)) return null;
  const rows = await withCover().where(
    anyStatus ? eq(projects.slug, slug) : and(eq(projects.slug, slug), eq(projects.status, "published")),
  );
  const r = rows[0];
  if (!r) return null;
  return {
    ...serializeProject(r.row, r.etag, true),
    body_md: r.row.body_md,
    body_html: await renderMarkdown(r.row.body_md),
    cover_etag: r.etag,
  };
}

export async function fetchSearchIndex(): Promise<Record<string, string>> {
  const rows = await getDb()
    .select({ slug: projects.slug, body: projects.body_md })
    .from(projects)
    .where(eq(projects.status, "published"));
  return Object.fromEntries(rows.map((r) => [r.slug, markdownToText(r.body)]));
}

// The uploaded cover if there is one, else the reel thumbnail.
export async function fetchCover(slug: string): Promise<{ image: Buffer; etag: string } | null> {
  if (!SLUG_RE.test(slug)) return null;
  const db = getDb();
  const published = and(eq(projects.slug, slug), eq(projects.status, "published"));
  const uploaded = await db
    .select({ image: covers.image, etag: covers.etag })
    .from(covers)
    .innerJoin(projects, eq(projects.id, covers.project_id))
    .where(published);
  if (uploaded[0]) return uploaded[0];
  const reel = await db
    .select({ image: reelCovers.image, etag: reelCovers.etag })
    .from(reelCovers)
    .innerJoin(projects, eq(projects.id, reelCovers.project_id))
    .where(published);
  const r = reel[0];
  return r?.image && r.etag ? { image: r.image, etag: r.etag } : null;
}

// slug -> etag of the stored reel thumbnail. Not cached: thumbnails arrive in the background,
// after the write that cleared the page cache, and this is one small query.
export async function fetchReelCoverEtags(): Promise<Map<string, string>> {
  const rows = await getDb()
    .select({ slug: projects.slug, etag: reelCovers.etag })
    .from(reelCovers)
    .innerJoin(projects, eq(projects.id, reelCovers.project_id))
    .where(and(eq(projects.status, "published"), isNotNull(reelCovers.etag)));
  return new Map(rows.map((r) => [r.slug, r.etag!]));
}

// Everything, for an off-site copy.
export async function fetchExport() {
  const db = getDb();
  const [rows, revisions, coverRows] = await Promise.all([
    db.select().from(projects).orderBy(projects.created_at),
    db.select().from(projectRevisions).orderBy(projectRevisions.created_at),
    db.select().from(covers),
  ]);
  const coverBy = new Map(coverRows.map((c) => [c.project_id, c]));
  return {
    exported_at: new Date().toISOString(),
    format: 1,
    projects: rows.map((p) => {
      const c = coverBy.get(p.id);
      return {
        ...p,
        cover: c ? { type: "image/jpeg", etag: c.etag, base64: Buffer.from(c.image).toString("base64") } : null,
        revisions: revisions
          .filter((r) => r.project_id === p.id)
          .map((r) => ({ revision: r.revision, action: r.action, key_name: r.key_name, created_at: r.created_at, snapshot: r.snapshot })),
      };
    }),
  };
}

export const getPublishedProjects = unstable_cache(() => fetchProjects("published"), ["projects-list"], {
  tags: [TAG_PROJECTS],
});

export const getSearchIndex = unstable_cache(fetchSearchIndex, ["projects-search-index"], { tags: [TAG_PROJECTS] });

export function getPublishedProject(slug: string): Promise<ProjectPage | null> {
  if (!SLUG_RE.test(slug)) return Promise.resolve(null);
  return unstable_cache(() => fetchProject(slug), ["project", slug], { tags: [projectTag(slug)] })();
}
