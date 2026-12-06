"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import photo1 from "@/public/cta/photo-1.webp";
import photo2 from "@/public/cta/photo-2.webp";
import photo3 from "@/public/cta/photo-3.webp";
import photo4 from "@/public/cta/photo-4.webp";
import photo5 from "@/public/cta/photo-5.webp";
import stickerBoba from "@/public/cta/sticker-boba.webp";
import stickerFlag from "@/public/cta/sticker-flag.webp";
import stickerHack from "@/public/cta/sticker-hack.webp";

// A pinboard of photos and stickers from Hack Club (hackclub.com) that can be dragged
// around and shuffled. Positions are the centre of each item, in % of the board.
type Item = { id: string; src: StaticImageData; alt: string; kind: "photo" | "sticker"; w: number };
type Place = { x: number; y: number; r: number; z: number };

const ITEMS: Item[] = [
  { id: "p1", src: photo1, alt: "Teenagers working on laptops at a Hack Club event", kind: "photo", w: 46 },
  { id: "p2", src: photo2, alt: "Hack Clubbers on a beach at sunset", kind: "photo", w: 44 },
  { id: "p3", src: photo3, alt: "A group building together at a Hack Club hackathon", kind: "photo", w: 44 },
  { id: "p4", src: photo4, alt: "A big group of Hack Clubbers at a long table", kind: "photo", w: 42 },
  { id: "p5", src: photo5, alt: "Friends smiling at their laptops at a Hack Club event", kind: "photo", w: 46 },
  { id: "s1", src: stickerFlag, alt: "", kind: "sticker", w: 21 },
  { id: "s2", src: stickerBoba, alt: "", kind: "sticker", w: 15 },
  { id: "s3", src: stickerHack, alt: "", kind: "sticker", w: 14 },
];

const START: Record<string, Place> = {
  p1: { x: 28, y: 27, r: -6, z: 1 },
  p2: { x: 71, y: 22, r: 5, z: 2 },
  p3: { x: 31, y: 72, r: 4, z: 3 },
  p4: { x: 72, y: 70, r: -4, z: 4 },
  p5: { x: 51, y: 47, r: -2, z: 5 },
  s1: { x: 88, y: 46, r: 12, z: 6 },
  s2: { x: 9, y: 50, r: -10, z: 7 },
  s3: { x: 52, y: 90, r: 7, z: 8 },
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const tilt = (max: number) => Math.round((Math.random() * 2 - 1) * max);

export function CtaBoard() {
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; px: number; py: number; x: number; y: number } | null>(null);
  const top = useRef(ITEMS.length);
  const [places, setPlaces] = useState(START);
  const [dragging, setDragging] = useState<string | null>(null);

  const move = (id: string, p: Partial<Place>) => setPlaces((all) => ({ ...all, [id]: { ...all[id]!, ...p } }));

  const down = (id: string) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = places[id]!;
    drag.current = { id, px: e.clientX, py: e.clientY, x: p.x, y: p.y };
    setDragging(id);
    move(id, { z: ++top.current, r: 0 });
  };

  const moveTo = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const rect = board.current?.getBoundingClientRect();
    if (!d || !rect) return;
    move(d.id, {
      x: clamp(d.x + ((e.clientX - d.px) / rect.width) * 100, 4, 96),
      y: clamp(d.y + ((e.clientY - d.py) / rect.height) * 100, 6, 94),
    });
  };

  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(null);
    move(d.id, { r: tilt(7) });
  };

  const shuffle = () => {
    const order = [...ITEMS].sort(() => Math.random() - 0.5);
    setPlaces(
      Object.fromEntries(
        order.map((item, i) => [
          item.id,
          {
            x: item.kind === "photo" ? 24 + Math.random() * 52 : 8 + Math.random() * 84,
            y: item.kind === "photo" ? 22 + Math.random() * 56 : 10 + Math.random() * 80,
            r: tilt(item.kind === "photo" ? 8 : 14),
            z: ++top.current + i,
          },
        ]),
      ),
    );
  };

  return (
    <div className="cta-board-wrap">
      <div className="cta-board" ref={board}>
        {ITEMS.map((item) => {
          const p = places[item.id]!;
          return (
            <div
              key={item.id}
              className={`pin pin-${item.kind}${dragging === item.id ? " is-dragging" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${item.w}%`, zIndex: p.z, ["--r" as string]: `${p.r}deg` }}
              onPointerDown={down(item.id)}
              onPointerMove={moveTo}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <Image src={item.src} alt={item.alt} sizes="(max-width: 860px) 45vw, 260px" draggable={false} />
            </div>
          );
        })}
      </div>
      <p className="cta-board-hint">
        <span>Drag the photos around</span>
        <button type="button" onClick={shuffle}>
          Shuffle
        </button>
      </p>
    </div>
  );
}
