import { authenticateWrite, handle, json, touched } from "@/lib/api";
import { publishProject } from "@/lib/projects";

export const dynamic = "force-dynamic";

export const POST = handle<{ slug: string }>(async (req, { slug }) => {
  const actor = await authenticateWrite(req, "admin");
  const project = await publishProject(slug, actor);
  touched(project.slug);
  return json({ project, url: project.url });
});
