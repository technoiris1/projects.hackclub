import { authenticate, authenticateWrite, handle, json, readJson, touched } from "@/lib/api";
import { fetchProjects, getPublishedProjects } from "@/lib/data";
import { ApiError } from "@/lib/errors";
import { createProject } from "@/lib/projects";
import { STATUSES, type Status } from "@/lib/schema";

export const dynamic = "force-dynamic";

// Public: published projects, without bodies.
// With an admin key, ?status=all|pending|hidden lists the others too.
export const GET = handle(async (req) => {
  const status = new URL(req.url).searchParams.get("status") ?? "published";
  if (status === "published") {
    const list = await getPublishedProjects();
    return json({ projects: list.map(({ cover_etag: _e, ...p }) => p) });
  }
  if (status !== "all" && !STATUSES.includes(status as Status)) {
    throw new ApiError(400, "validation", "Invalid status", { status: ["Use published, pending, hidden or all"] });
  }
  await authenticate(req, "admin");
  const list = await fetchProjects(status as Status | "all");
  return json({ projects: list.map(({ cover_etag: _e, ...p }) => p) });
});

export const POST = handle(async (req) => {
  const actor = await authenticateWrite(req, "write");
  const project = await createProject(await readJson(req), actor);
  touched(project.slug);
  return json({ project, url: project.url }, 201);
});
