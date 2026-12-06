import { getSearchIndex } from "@/lib/data";

export const dynamic = "force-dynamic";

// slug -> plain body text, fetched by the home page the first time the search box is used.
export async function GET(): Promise<Response> {
  return Response.json(await getSearchIndex(), { headers: { "Cache-Control": "public, max-age=60" } });
}
