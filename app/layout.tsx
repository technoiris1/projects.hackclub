import type { Metadata, Viewport } from "next";
import { FOOTER_TEXT, SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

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
    { media: "(prefers-color-scheme: light)", color: "#f9fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#17171d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="page">{children}</div>
        <footer className="footer">
          <p>{FOOTER_TEXT}</p>
        </footer>
      </body>
    </html>
  );
}
