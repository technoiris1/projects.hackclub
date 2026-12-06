import { Footer } from "@/components/footer";
import { MobileBar, Sidebar } from "@/components/sidebar";
import { getPublishedProjects } from "@/lib/data";

export const dynamic = "force-dynamic";

// The shell around every public page: sidebar on wide screens, a top bar on phones.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const projects = await getPublishedProjects().catch(() => []);
  const counts = new Map<string, number>();
  for (const p of projects) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 14)
    .map(([tag, count]) => ({ tag, count }));

  return (
    <div className="shell">
      <Sidebar total={projects.length} tags={tags} />
      <div className="main-col">
        <MobileBar />
        <div className="content">{children}</div>
        <Footer />
      </div>
    </div>
  );
}
