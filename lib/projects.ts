// The write path. The API handlers, the seed script and the tests all go through these functions.
import { and, desc, eq, sql } from "drizzle-orm";
import { processCover } from "./covers";
import { getDb } from "./db";
import { covers, projectRevisions, projects, type ProjectRow, type RevisionRow } from "./db/schema";
import { ApiError, notFound } from "./errors";
import { hasScope, type Actor } from "./keys";
import { createProjectSchema, fieldErrors, SLUG_RE, updateProjectSchema, type Status } from "./schema";
import { coverPath, pageUrl, siteUrl } from "./site";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  maker: string;
  repo_url: string;
  link_url: string | null;
  program: string | null;
  tags: string[];
  reels: string[];
  body_md?: string;
  posted_at: string;
  cta: string;
  status: Status;
  cover_url: string | null;
  url: string;
  created_at: string;
  updated_at: string;
};

export type ProjectWithEtag = { row: ProjectRow; coverEtag: string | null };

export function serializeProject(row: ProjectRow, coverEtag: string | null, withBody = true): Project {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    maker: row.maker,
    repo_url: row.repo_url,
    link_url: row.link_url,
    program: row.program,
    tags: row.tags,
    reels: row.reels,
    ...(withBody ? { body_md: row.body_md } : {}),
    posted_at: row.posted_at,
    cta: row.cta,
    status: row.status as Status,
    cover_url: coverEtag ? siteUrl() + coverPath(row.slug, coverEtag) : null,
    url: pageUrl(row.slug),
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

type Action = "create" | "update" | "hide" | "restore";
type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

function snapshotOf(row: ProjectRow): Record<string, unknown> {
  return JSON.parse(JSON.stringify(row)) as Record<string, unknown>;
}

async function writeRevision(tx: Tx, row: ProjectRow, action: Action, actor: Actor): Promise<number> {
  const last = await tx
    .select({ max: sql<number>`coalesce(max(${projectRevisions.revision}), 0)::int` })
    .from(projectRevisions)
    .where(eq(projectRevisions.project_id, row.id));
  const revision = (last[0]?.max ?? 0) + 1;
  await tx.insert(projectRevisions).values({
    project_id: row.id,
    revision,
    snapshot: snapshotOf(row),
    action,
    key_name: actor.name,
  });
  return revision;
}

async function lockRow(tx: Tx, slug: string): Promise<ProjectRow> {
  if (!SLUG_RE.test(slug)) throw notFound();
  const rows = await tx.select().from(projects).where(eq(projects.slug, slug)).for("update");
  const row = rows[0];
  if (!row) throw notFound();
  return row;
}

async function coverEtagOf(tx: Tx, projectId: string): Promise<string | null> {
  const rows = await tx.select({ etag: covers.etag }).from(covers).where(eq(covers.project_id, projectId));
  return rows[0]?.etag ?? null;
}

async function putCover(tx: Tx, projectId: string, cover: { image: Buffer; etag: string }): Promise<void> {
  await tx
    .insert(covers)
    .values({ project_id: projectId, image: cover.image, etag: cover.etag })
    .onConflictDoUpdate({
      target: covers.project_id,
      set: { image: cover.image, etag: cover.etag, updated_at: sql`now()` },
    });
}

export async function createProject(input: unknown, actor: Actor): Promise<Project> {
  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) throw new ApiError(400, "validation", "Invalid project", fieldErrors(parsed.error));
  const { cover: coverInput, ...data } = parsed.data;
  const cover = coverInput ? await processCover(coverInput) : null;
  const status: Status = hasScope(actor, "publish") ? "published" : "pending";

  return getDb().transaction(async (tx) => {
    const inserted = await tx
      .insert(projects)
      .values({ ...data, status, created_by_key: actor.name, updated_by_key: actor.name })
      .onConflictDoNothing({ target: projects.slug })
      .returning();
    const row = inserted[0];
    if (!row) throw new ApiError(409, "conflict", `A project with the slug "${data.slug}" already exists`);
    // There is no "before" for a new project, so revision 1 holds the row as created.
    await writeRevision(tx, row, "create", actor);
    if (cover) await putCover(tx, row.id, cover);
    return serializeProject(row, cover?.etag ?? null);
  });
}

export async function updateProject(slug: string, input: unknown, actor: Actor): Promise<Project> {
  const parsed = updateProjectSchema.safeParse(input);
  if (!parsed.success) throw new ApiError(400, "validation", "Invalid update", fieldErrors(parsed.error));
  const { cover: coverInput, ...changes } = parsed.data;
  const cover = coverInput ? await processCover(coverInput) : null;

  return getDb().transaction(async (tx) => {
    const before = await lockRow(tx, slug);
    if (before.status !== "pending" && !hasScope(actor, "publish")) {
      throw new ApiError(403, "forbidden", "This key can only edit pending projects (it lacks the publish scope)");
    }
    await writeRevision(tx, before, "update", actor);
    const updated = await tx
      .update(projects)
      .set({ ...changes, updated_at: sql`now()`, updated_by_key: actor.name })
      .where(eq(projects.id, before.id))
      .returning();
    if (cover) await putCover(tx, before.id, cover);
    if (coverInput === null) await tx.delete(covers).where(eq(covers.project_id, before.id));
    return serializeProject(updated[0]!, await coverEtagOf(tx, before.id));
  });
}

async function setStatus(slug: string, actor: Actor, action: Action, to: Status, from?: Status): Promise<Project> {
  return getDb().transaction(async (tx) => {
    const before = await lockRow(tx, slug);
    const etag = await coverEtagOf(tx, before.id);
    if (before.status === to) return serializeProject(before, etag);
    if (from && before.status !== from) {
      throw new ApiError(409, "conflict", `Only ${from} projects can be ${to}; this one is ${before.status}`);
    }
    await writeRevision(tx, before, action, actor);
    const updated = await tx
      .update(projects)
      .set({ status: to, updated_at: sql`now()`, updated_by_key: actor.name })
      .where(eq(projects.id, before.id))
      .returning();
    return serializeProject(updated[0]!, etag);
  });
}

export const publishProject = (slug: string, actor: Actor) => setStatus(slug, actor, "update", "published", "pending");
export const hideProject = (slug: string, actor: Actor) => setStatus(slug, actor, "hide", "hidden");

export type Revision = { revision: number; action: string; key_name: string; created_at: string; snapshot: unknown };

function serializeRevision(r: RevisionRow): Revision {
  return {
    revision: r.revision,
    action: r.action,
    key_name: r.key_name,
    created_at: new Date(r.created_at).toISOString(),
    snapshot: r.snapshot,
  };
}

export async function listRevisions(slug: string): Promise<Revision[]> {
  const db = getDb();
  if (!SLUG_RE.test(slug)) throw notFound();
  const row = (await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, slug)))[0];
  if (!row) throw notFound();
  const rows = await db
    .select()
    .from(projectRevisions)
    .where(eq(projectRevisions.project_id, row.id))
    .orderBy(desc(projectRevisions.revision));
  return rows.map(serializeRevision);
}

// Puts the project back to the state saved in revision `rev` (content and status; not the cover).
// The state being replaced is saved as a new "restore" revision, so a restore can itself be undone.
export async function restoreProject(slug: string, rev: number, actor: Actor): Promise<Project> {
  if (!Number.isInteger(rev) || rev < 1) throw notFound("Revision");
  return getDb().transaction(async (tx) => {
    const before = await lockRow(tx, slug);
    const found = await tx
      .select()
      .from(projectRevisions)
      .where(and(eq(projectRevisions.project_id, before.id), eq(projectRevisions.revision, rev)));
    const target = found[0];
    if (!target) throw notFound("Revision");
    const s = target.snapshot as ProjectRow;
    await writeRevision(tx, before, "restore", actor);
    const updated = await tx
      .update(projects)
      .set({
        title: s.title,
        summary: s.summary,
        maker: s.maker,
        repo_url: s.repo_url,
        link_url: s.link_url,
        program: s.program,
        tags: s.tags,
        reels: s.reels,
        body_md: s.body_md,
        posted_at: s.posted_at,
        cta: s.cta,
        status: s.status,
        updated_at: sql`now()`,
        updated_by_key: actor.name,
      })
      .where(eq(projects.id, before.id))
      .returning();
    return serializeProject(updated[0]!, await coverEtagOf(tx, before.id));
  });
}
