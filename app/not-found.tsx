import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Logo } from "@/components/icons";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="main-col">
      <div className="plain-bar">
        <Link href="/" className="side-brand">
          <Logo />
        </Link>
      </div>
      <div className="content content-narrow">
        <main className="card empty">
          <h1>This page doesn&apos;t exist.</h1>
          <p>The link may be mistyped, or the project may have been taken down.</p>
          <Link href="/" className="btn-primary">
            See all projects
          </Link>
        </main>
      </div>
      <Footer />
    </div>
  );
}
