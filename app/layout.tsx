import type { Metadata, Viewport } from "next";
import { Anybody, DM_Mono, Newsreader } from "next/font/google";
import { FOOTER_TEXT, SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

// Downloaded at build time and served from this site: no requests to Google at runtime.
const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const body = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-body", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

const DESCRIPTION = "Every project from the projects.hackclub reels, with the full story behind each one.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `Things teenagers built: ${SITE_NAME}`, template: `%s: ${SITE_NAME}` },
    description: DESCRIPTION,
    openGraph: { siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2eadb" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <div className="page">{children}</div>
        <footer className="footer">
          <p>{FOOTER_TEXT}</p>
        </footer>
      </body>
    </html>
  );
}
