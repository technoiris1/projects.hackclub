import Image from "next/image";
import Link from "next/link";
import stamp from "@/public/stamp.png";
import { INSTAGRAM_URL, SITE_NAME, YOUTUBE_URL } from "@/lib/site";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <Image src={stamp} alt="" width={40} height={40} sizes="40px" />
        <span>{SITE_NAME}</span>
      </Link>
      <div className="header-actions">
        <a href={INSTAGRAM_URL} className="header-link" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
          </svg>
          <span>Instagram</span>
        </a>
        <a href={YOUTUBE_URL} className="header-link" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <rect x="2.5" y="5" width="19" height="14" rx="4" />
            <path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" />
          </svg>
          <span>YouTube</span>
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
