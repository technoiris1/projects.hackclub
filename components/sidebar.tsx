"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { INSTAGRAM_URL } from "@/lib/site";
import { IconExternal, IconGrid, IconHash, Logo } from "./icons";
import { ThemeButton, ThemeToggle } from "./theme-toggle";

type Props = { total: number; tags: { tag: string; count: number }[] };

function Nav({ total, tags, active }: Props & { active: string | null }) {
  return (
    <nav className="side-nav" aria-label="Projects">
      <Link href="/" className="side-link" aria-current={active === "" ? "page" : undefined}>
        <IconGrid />
        All projects
        <span className="side-count">{total}</span>
      </Link>
      {tags.length > 0 && <div className="side-label">Tags</div>}
      {tags.map(({ tag, count }) => (
        <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}`} className="side-link" aria-current={active === tag ? "page" : undefined}>
          <IconHash />
          <span className="side-text">{tag}</span>
          <span className="side-count">{count}</span>
        </Link>
      ))}
    </nav>
  );
}

// Highlights the current filter. It reads the URL, which the home page keeps in step with the filters.
function ActiveNav(props: Props) {
  const path = usePathname();
  const tag = useSearchParams().get("tag") ?? "";
  return <Nav {...props} active={path === "/" ? tag : null} />;
}

export function Sidebar(props: Props) {
  return (
    <aside className="sidebar">
      <div className="side-top">
        <Link href="/" className="side-brand">
          <Logo />
        </Link>
      </div>
      <Suspense fallback={<Nav {...props} active={null} />}>
        <ActiveNav {...props} />
      </Suspense>
      <div className="side-bottom">
        <ThemeToggle />
        <a href={INSTAGRAM_URL} className="btn-secondary btn-full" rel="noopener">
          <IconExternal width={15} height={15} />
          Instagram
        </a>
      </div>
    </aside>
  );
}

export function MobileBar() {
  return (
    <div className="mobile-bar">
      <Link href="/" className="side-brand">
        <Logo />
      </Link>
      <div className="mobile-actions">
        <a href={INSTAGRAM_URL} className="mobile-link" rel="noopener">
          Instagram
        </a>
        <ThemeButton />
      </div>
    </div>
  );
}
