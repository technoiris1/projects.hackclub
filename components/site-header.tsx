import Link from "next/link";
import { INSTAGRAM_URL, SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="dot" aria-hidden="true" />
        {SITE_NAME}
      </Link>
      <a href={INSTAGRAM_URL} className="header-link" rel="noopener">
        Instagram
      </a>
    </header>
  );
}
