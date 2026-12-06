"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import photo1 from "@/public/cta/photo-1.webp";
import photo2 from "@/public/cta/photo-2.webp";
import photo3 from "@/public/cta/photo-3.webp";
import photo4 from "@/public/cta/photo-4.webp";
import photo5 from "@/public/cta/photo-5.webp";
import photo6 from "@/public/cta/photo-6.webp";
import photo7 from "@/public/cta/photo-7.webp";
import photo8 from "@/public/cta/photo-8.webp";
import stickerBoba from "@/public/cta/sticker-boba.webp";
import stickerFlag from "@/public/cta/sticker-flag.webp";
import stickerHack from "@/public/cta/sticker-hack.webp";

// Photos and stickers from hackclub.com, fanned down both edges of the closing band the way
// hackclub.com does it. They drift with the cursor (each at its own depth), and the ones near
// the cursor lean away and lift.
//
// d = position on wide screens and s = position on phones: the top-left corner in % of the
// layer, w = width in %, r = tilt. Items without s are hidden on phones.
type Spot = { x: number; y: number; w: number };
type Item = { src: StaticImageData; alt: string; kind: "photo" | "sticker"; r: number; depth: number; d: Spot; s?: Spot };

const ITEMS: Item[] = [
  { src: photo6, alt: "Teenagers at laptops in a Hack Club workshop", kind: "photo", r: -8, depth: 0.6, d: { x: 1, y: 3, w: 21 }, s: { x: 0, y: 4, w: 46 } },
  { src: photo1, alt: "Hack Clubbers working together at an event", kind: "photo", r: 6, depth: 1, d: { x: -2, y: 25, w: 22 }, s: { x: 27, y: 0, w: 46 } },
  { src: photo2, alt: "Hack Clubbers on a beach at sunset", kind: "photo", r: -5, depth: 0.8, d: { x: 3, y: 47, w: 21 }, s: { x: 54, y: 7, w: 46 } },
  { src: photo3, alt: "A group building together at a Hack Club hackathon", kind: "photo", r: 7, depth: 1.2, d: { x: -1, y: 68, w: 22 } },
  { src: photo5, alt: "Friends smiling at their laptops at a Hack Club event", kind: "photo", r: 7, depth: 0.7, d: { x: 78, y: 4, w: 21 }, s: { x: 6, y: 42, w: 46 } },
  { src: photo4, alt: "A big group of Hack Clubbers at a long table", kind: "photo", r: -6, depth: 1.1, d: { x: 81, y: 26, w: 22 }, s: { x: 47, y: 45, w: 46 } },
  { src: photo7, alt: "Teenagers working on a project at a Hack Club event", kind: "photo", r: 5, depth: 0.9, d: { x: 77, y: 48, w: 21 } },
  { src: photo8, alt: "Hack Clubbers gathered outside at night", kind: "photo", r: -7, depth: 1.3, d: { x: 80, y: 69, w: 22 } },
  { src: stickerBoba, alt: "", kind: "sticker", r: -10, depth: 1.8, d: { x: 18, y: 76, w: 6.5 }, s: { x: 80, y: 62, w: 18 } },
  { src: stickerFlag, alt: "", kind: "sticker", r: 12, depth: 1.6, d: { x: 72, y: 8, w: 9 } },
  { src: stickerHack, alt: "", kind: "sticker", r: 8, depth: 2, d: { x: 75, y: 80, w: 6 } },
];

const PARALLAX_PX = 24; // how far a layer of depth 1 drifts as the cursor crosses the band
const REACH_PX = 320; // how close the cursor must be to push a photo
const PUSH_PX = 38;

const pct = (n: number) => `${n}%`;

export function CtaPhotos() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    const band = root?.closest<HTMLElement>(".cta");
    if (!root || !band) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pins = [...root.querySelectorAll<HTMLElement>(".pin")];
    const depth = pins.map((p) => Number(p.dataset.depth ?? 1));
    const now = pins.map(() => ({ x: 0, y: 0, s: 1, r: 0 }));
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;

    const tick = () => {
      frame = 0;
      const box = band.getBoundingClientRect();
      let moving = false;
      pins.forEach((pin, i) => {
        const cur = now[i]!;
        const goal = { x: 0, y: 0, s: 1, r: 0 };
        if (pointer) {
          // drift: everything moves a little with the cursor, nearer layers more
          const nx = (pointer.x - box.left) / box.width - 0.5;
          const ny = (pointer.y - box.top) / box.height - 0.5;
          goal.x = -nx * PARALLAX_PX * depth[i]!;
          goal.y = -ny * PARALLAX_PX * depth[i]!;
          // push: photos close to the cursor lean away from it and lift
          const r = pin.getBoundingClientRect();
          const cx = r.left + r.width / 2 - cur.x;
          const cy = r.top + r.height / 2 - cur.y;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < REACH_PX) {
            const k = (1 - dist / REACH_PX) ** 1.5;
            goal.x += (dx / dist) * PUSH_PX * k;
            goal.y += (dy / dist) * PUSH_PX * k;
            goal.s = 1 + 0.08 * k;
            goal.r = (dx > 0 ? 1 : -1) * 5 * k;
          }
        }
        cur.x += (goal.x - cur.x) * 0.12;
        cur.y += (goal.y - cur.y) * 0.12;
        cur.s += (goal.s - cur.s) * 0.12;
        cur.r += (goal.r - cur.r) * 0.12;
        if (Math.abs(goal.x - cur.x) + Math.abs(goal.y - cur.y) > 0.1 || Math.abs(goal.s - cur.s) > 0.001) moving = true;
        pin.style.setProperty("--mx", `${cur.x.toFixed(2)}px`);
        pin.style.setProperty("--my", `${cur.y.toFixed(2)}px`);
        pin.style.setProperty("--ms", cur.s.toFixed(4));
        pin.style.setProperty("--mr", `${cur.r.toFixed(2)}deg`);
      });
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };

    band.addEventListener("pointermove", onMove);
    band.addEventListener("pointerleave", onLeave);
    return () => {
      band.removeEventListener("pointermove", onMove);
      band.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="cta-photos" ref={layer}>
      {ITEMS.map((item) => (
        <div
          key={item.src.src}
          className={`pin pin-${item.kind}${item.s ? "" : " pin-wide-only"}`}
          data-depth={item.depth}
          style={
            {
              "--dx": pct(item.d.x),
              "--dy": pct(item.d.y),
              "--dw": pct(item.d.w),
              "--sx": pct(item.s?.x ?? 0),
              "--sy": pct(item.s?.y ?? 0),
              "--sw": pct(item.s?.w ?? 0),
              "--r": `${item.r}deg`,
            } as CSSProperties
          }
        >
          <Image src={item.src} alt={item.alt} sizes="(max-width: 820px) 46vw, 22vw" draggable={false} />
        </div>
      ))}
    </div>
  );
}
