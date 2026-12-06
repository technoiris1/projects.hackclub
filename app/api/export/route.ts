import { authenticate, handle } from "@/lib/api";
import { fetchExport } from "@/lib/data";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  await authenticate(req, "admin");
  const data = await fetchExport();
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="projects-export-${data.exported_at.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
