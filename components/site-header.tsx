import Image from "next/image";
import Link from "next/link";
import stamp from "@/public/stamp.png";
import { INSTAGRAM_URL, SITE_NAME } from "@/lib/site";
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
          Instagram
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
