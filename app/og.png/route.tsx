import { ogImage } from "@/lib/og";

export const dynamic = "force-dynamic";

export function GET() {
  return ogImage("Things teenagers built.", 86400);
}
