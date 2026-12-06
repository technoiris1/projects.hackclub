import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="home">
        <div className="empty">
          <h1>This page doesn&apos;t exist.</h1>
          <p>The link may be mistyped, or the project may have been taken down.</p>
          <Link href="/" className="pill pill-primary">
            See all projects
          </Link>
        </div>
      </main>
    </>
  );
}
