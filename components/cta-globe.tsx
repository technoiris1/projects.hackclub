import Image from "next/image";
import type { CSSProperties } from "react";
import photo1 from "@/public/cta/photo-1.webp";
import photo2 from "@/public/cta/photo-2.webp";
import photo3 from "@/public/cta/photo-3.webp";
import photo4 from "@/public/cta/photo-4.webp";
import photo5 from "@/public/cta/photo-5.webp";
import photo6 from "@/public/cta/photo-6.webp";

// A spinning earth with photos from Hack Club events (from hackclub.com) orbiting it.
// Pure CSS: the continents (public/cta/earth.svg, drawn from Natural Earth's public-domain
// land outlines) scroll across a round mask, and the ring of photos turns around it.
// Hovering pauses the orbit; the photo under the cursor grows.
const PHOTOS = [
  { src: photo1, size: 1 },
  { src: photo2, size: 0.84 },
  { src: photo3, size: 1.08 },
  { src: photo4, size: 0.8 },
  { src: photo5, size: 0.94 },
  { src: photo6, size: 0.86 },
];

export function CtaGlobe() {
  return (
    <div className="cta-visual" aria-hidden="true">
      <div className="globe">
        <div className="globe-land" />
      </div>
      <div className="orbit">
        {PHOTOS.map((p, i) => (
          <div key={p.src.src} className="orbit-item" style={{ "--i": i, "--size": p.size } as CSSProperties}>
            <div className="orbit-photo">
              <Image src={p.src} alt="" sizes="200px" draggable={false} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
