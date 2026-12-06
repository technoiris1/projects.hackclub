"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import photo1 from "@/public/cta/photo-1.webp";
import photo2 from "@/public/cta/photo-2.webp";
import photo3 from "@/public/cta/photo-3.webp";
import photo4 from "@/public/cta/photo-4.webp";
import photo5 from "@/public/cta/photo-5.webp";
import photo6 from "@/public/cta/photo-6.webp";
import photo8 from "@/public/cta/photo-8.webp";
import stickerBoba from "@/public/cta/sticker-boba.webp";
import stickerHack from "@/public/cta/sticker-hack.webp";

// Photos from Hack Club events, held like a hand of cards rising from the bottom of the band.
// The card nearest the cursor (or finger) lifts and straightens; its neighbours lean away.
const PHOTOS = [
  { src: photo6, alt: "Teenagers at laptops in a Hack Club workshop" },
  { src: photo1, alt: "Hack Clubbers working together at an event" },
  { src: photo2, alt: "Hack Clubbers on a beach at sunset" },
  { src: photo5, alt: "Friends smiling at their laptops at a Hack Club event" },
  { src: photo4, alt: "A big group of Hack Clubbers at a long table" },
  { src: photo3, alt: "A group building together at a Hack Club hackathon" },
  { src: photo8, alt: "Hack Clubbers gathered outside at night" },
];

const STEP = 11; // degrees between cards at rest
const SPREAD = 6; // how far neighbours lean away from the chosen card, in degrees
const LIFT = 56; // px the chosen card rises
const MID = (PHOTOS.length - 1) / 2;
const PIVOT = 2.6; // the pivot is this many card heights below the top of a card; matches transform-origin in globals.css

export function CtaFan() {
  const fan = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = fan.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cards = [...root.querySelectorAll<HTMLElement>(".fan-card")];
    const now = cards.map(() => ({ a: 0, lift: 0, s: 1 }));
    let focus: number | null = null; // the card index under the pointer, as a fraction
    let frame = 0;
    let release = 0;

    const tick = () => {
      frame = 0;
      let moving = false;
      cards.forEach((card, i) => {
        const cur = now[i]!;
        const goal = { a: 0, lift: 0, s: 1 };
        if (focus !== null) {
          const d = i - focus;
          const near = Math.exp(-(d * d) / 0.7);
          goal.a = SPREAD * Math.tanh(d * 1.4) - (i - MID) * STEP * 0.35 * near;
          goal.lift = LIFT * near;
          goal.s = 1 + 0.07 * near;
        }
        cur.a += (goal.a - cur.a) * 0.14;
        cur.lift += (goal.lift - cur.lift) * 0.14;
        cur.s += (goal.s - cur.s) * 0.14;
        if (Math.abs(goal.a - cur.a) > 0.02 || Math.abs(goal.lift - cur.lift) > 0.1) moving = true;
        card.style.setProperty("--da", `${cur.a.toFixed(2)}deg`);
        card.style.setProperty("--lift", `${(-cur.lift).toFixed(1)}px`);
        card.style.setProperty("--s", cur.s.toFixed(4));
        card.style.zIndex = String(focus === null ? i + 1 : 100 - Math.round(Math.abs(i - focus) * 10));
      });
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // Which card the pointer is over: its angle around the point the fan pivots on.
    const pick = (e: PointerEvent) => {
      const mid = cards[Math.round(MID)]!;
      const box = root.getBoundingClientRect();
      const ox = box.left + box.width / 2;
      const oy = mid.getBoundingClientRect().top + mid.offsetHeight * PIVOT;
      const angle = (Math.atan2(e.clientX - ox, oy - e.clientY) * 180) / Math.PI;
      focus = Math.min(cards.length - 1, Math.max(0, angle / STEP + MID));
      window.clearTimeout(release);
      wake();
    };
    const leave = (e: PointerEvent) => {
      const after = e.pointerType === "mouse" ? 0 : 700;
      release = window.setTimeout(() => {
        focus = null;
        wake();
      }, after);
    };

    root.addEventListener("pointermove", pick);
    root.addEventListener("pointerdown", pick);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerup", leave);
    root.addEventListener("pointercancel", leave);
    return () => {
      root.removeEventListener("pointermove", pick);
      root.removeEventListener("pointerdown", pick);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerup", leave);
      root.removeEventListener("pointercancel", leave);
      window.clearTimeout(release);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="cta-fan" ref={fan}>
      {PHOTOS.map((p, i) => (
        <div key={p.src.src} className="fan-card" style={{ "--a": `${(i - MID) * STEP}deg`, zIndex: i + 1 } as CSSProperties}>
          <Image src={p.src} alt={p.alt} sizes="(max-width: 700px) 140px, 230px" draggable={false} />
        </div>
      ))}
      <Image className="fan-sticker fan-sticker-left" src={stickerHack} alt="" sizes="90px" draggable={false} />
      <Image className="fan-sticker fan-sticker-right" src={stickerBoba} alt="" sizes="110px" draggable={false} />
    </div>
  );
}
