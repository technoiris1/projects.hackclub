import { authenticate, handle, json, touched } from "@/lib/api";
import { fetchProjects } from "@/lib/data";

export const dynamic = "force-dynamic";

// Clears the page cache. Only needed after the database was changed from outside
// the API (the seed script, or a restored backup).
export const POST = handle(async (req) => {
  await authenticate(req, "admin");
  const all = await fetchProjects("all");
  touched();
  for (const p of all) touched(p.slug);
  return json({ revalidated: all.length });
});
