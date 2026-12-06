import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import { FreshStart } from "@/components/fresh-start";
import { SiteFooter } from "@/components/site-footer";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

// Downloaded at build time and served from this site: no requests to Google at runtime.
const serif = IBM_Plex_Serif({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

const DESCRIPTION = "Every project from the projects.hackclub reels, with the full story behind each one.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `Teenagers making cool stuff: ${SITE_NAME}`, template: `%s: ${SITE_NAME}` },
    description: DESCRIPTION,
    openGraph: { siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

// Light is the default. A reader who picked dark gets it before the first paint.
// Scroll positions are not remembered: every page opens at the top (see FreshStart).
const THEME_SCRIPT = `try{history.scrollRestoration="manual";if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <FreshStart />
        <div className="page">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
