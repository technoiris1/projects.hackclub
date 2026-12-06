import { getPublishedProject } from "@/lib/data";
import { ogImage } from "@/lib/og";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const p = await getPublishedProject(slug).catch(() => null);
  if (!p) return new Response("Not found", { status: 404 });
  return ogImage(p.title, 3600);
}
