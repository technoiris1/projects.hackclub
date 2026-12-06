import { authenticateWrite, handle, json, touched } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { restoreProject } from "@/lib/projects";

export const dynamic = "force-dynamic";

export const POST = handle<{ slug: string; rev: string }>(async (req, { slug, rev }) => {
  const actor = await authenticateWrite(req, "admin");
  if (!/^\d{1,9}$/.test(rev)) throw notFound("Revision");
  const project = await restoreProject(slug, Number(rev), actor);
  touched(project.slug);
  return json({ project, url: project.url });
});
