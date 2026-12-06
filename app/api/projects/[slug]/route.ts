import { authenticateWrite, handle, json, optionalActor, readJson, touched } from "@/lib/api";
import { fetchProject, getPublishedProject } from "@/lib/data";
import { notFound } from "@/lib/errors";
import { hasScope } from "@/lib/keys";
import { hideProject, updateProject } from "@/lib/projects";

export const dynamic = "force-dynamic";
type P = { slug: string };

// Public: one published project with its body. An admin key can read any status.
export const GET = handle<P>(async (req, { slug }) => {
  const actor = await optionalActor(req);
  const project = actor && hasScope(actor, "admin") ? await fetchProject(slug, true) : await getPublishedProject(slug);
  if (!project) throw notFound();
  const { cover_etag: _e, ...rest } = project;
  return json({ project: rest, url: rest.url });
});

export const PATCH = handle<P>(async (req, { slug }) => {
  const actor = await authenticateWrite(req, "write");
  const project = await updateProject(slug, await readJson(req), actor);
  touched(project.slug);
  return json({ project, url: project.url });
});

// Soft delete: the project is hidden, never removed.
export const DELETE = handle<P>(async (req, { slug }) => {
  const actor = await authenticateWrite(req, "admin");
  const project = await hideProject(slug, actor);
  touched(project.slug);
  return json({ project, url: project.url });
});
