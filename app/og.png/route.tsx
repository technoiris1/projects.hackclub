import { ogImage } from "@/lib/og";

export const dynamic = "force-dynamic";

export function GET() {
  return ogImage("Teenagers making cool stuff", 86400);
}
