"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import photo1 from "@/public/cta/photo-1.webp";
import photo2 from "@/public/cta/photo-2.webp";
import photo3 from "@/public/cta/photo-3.webp";
import photo4 from "@/public/cta/photo-4.webp";
import photo5 from "@/public/cta/photo-5.webp";
import photo6 from "@/public/cta/photo-6.webp";
import boba from "@/public/cta/sticker-boba.webp";
import inside from "@/public/cta/sticker-inside.webp";
import japan from "@/public/cta/sticker-japan.webp";
import mac from "@/public/cta/sticker-mac.webp";
import orpheus from "@/public/cta/sticker-orpheus.webp";

// A loose pile of photos and stickers from Hack Club (hackclub.com). Anything can be
// dragged; whatever you pick up comes to the top. x and y are the item's centre and
// w its width, all in % of the collage.
type Item = { src: StaticImageData; sticker?: boolean; x: number; y: number; w: number; r: number };

const ITEMS: Item[] = [
  { src: photo2, x: 24, y: 28, w: 33, r: -7 },
  { src: photo1, x: 72, y: 24, w: 31, r: 5 },
  { src: photo5, x: 20, y: 73, w: 29, r: 4 },
  { src: photo4, x: 82, y: 67, w: 27, r: -4 },
  { src: photo3, x: 50, y: 50, w: 36, r: -2 },
  { src: photo6, x: 55, y: 83, w: 27, r: 6 },
  { src: orpheus, sticker: true, x: 9, y: 10, w: 19, r: -12 },
  { src: japan, sticker: true, x: 48, y: 14, w: 22, r: 8 },
  { src: boba, sticker: true, x: 94, y: 36, w: 14, r: 10 },
  { src: mac, sticker: true, x: 31, y: 92, w: 13, r: -8 },
  { src: inside, sticker: true, x: 88, y: 91, w: 15, r: 6 },
];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function CtaCollage() {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; px: number; py: number; x: number; y: number } | null>(null);
  const top = useRef(ITEMS.length);
  const [items, setItems] = useState(() => ITEMS.map((it, i) => ({ ...it, z: i + 1 })));
  const [held, setHeld] = useState<number | null>(null);

  const update = (i: number, patch: Partial<(typeof items)[number]>) =>
    setItems((all) => all.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  const down = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { i, px: e.clientX, py: e.clientY, x: items[i]!.x, y: items[i]!.y };
    setHeld(i);
    update(i, { z: ++top.current });
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const rect = box.current?.getBoundingClientRect();
    if (!d || !rect) return;
    update(d.i, {
      x: clamp(d.x + ((e.clientX - d.px) / rect.width) * 100, 0, 100),
      y: clamp(d.y + ((e.clientY - d.py) / rect.height) * 100, 0, 100),
    });
  };

  const up = () => {
    drag.current = null;
    setHeld(null);
  };

  return (
    <div className="collage" ref={box} aria-hidden="true">
      {items.map((it, i) => (
        <div
          key={it.src.src}
          className={`collage-item${it.sticker ? " is-sticker" : ""}${held === i ? " is-held" : ""}`}
          style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%`, zIndex: it.z, ["--r" as string]: `${it.r}deg` }}
          onPointerDown={down(i)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <Image src={it.src} alt="" sizes="(max-width: 860px) 40vw, 240px" draggable={false} />
        </div>
      ))}
    </div>
  );
}
