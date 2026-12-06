import { authenticate, handle, json } from "@/lib/api";
import { listRevisions } from "@/lib/projects";

export const dynamic = "force-dynamic";

export const GET = handle<{ slug: string }>(async (req, { slug }) => {
  await authenticate(req, "admin");
  return json({ revisions: await listRevisions(slug) });
});
