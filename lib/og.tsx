import { ImageResponse } from "next/og";
import { SITE_NAME } from "./site";

// A share image: the title in black on white, with a green dot beside the site name.
export function ogImage(title: string, maxAge: number): ImageResponse {
  const size = title.length > 50 ? 64 : title.length > 24 ? 84 : 112;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          color: "#111111",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
          <div style={{ width: 26, height: 26, borderRadius: 13, background: "#5c7f5a", marginRight: 16 }} />
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", fontSize: size, fontWeight: 400, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": `public, max-age=${maxAge}` } },
  );
}
