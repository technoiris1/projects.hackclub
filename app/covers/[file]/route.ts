import { fetchCover } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }): Promise<Response> {
  const { file } = await ctx.params;
  const cover = file.endsWith(".jpg") ? await fetchCover(file.slice(0, -4)).catch(() => null) : null;
  if (!cover) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const etag = `"${cover.etag}"`;
  const headers = { "Cache-Control": "public, max-age=86400", ETag: etag };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(cover.image), {
    headers: { ...headers, "Content-Type": "image/jpeg", "Content-Length": String(cover.image.length) },
  });
}
