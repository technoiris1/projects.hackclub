import type { Metadata } from "next";
import { AdminLoader } from "../../loader";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AdminLoader view="preview" slug={slug} />;
}
