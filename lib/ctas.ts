// Call-to-action blocks that end a project page.
// To add one: add an entry here, then set `cta: "<key>"` on the projects that
// should use it. The API rejects any `cta` that is not a key of this object.

export type Cta = { title: string; body: string; button: string; href: string };

export const ctas = {
  hackclub: {
    title: "Want to build stuff like this?",
    body: "Hack Club is a community of teenagers (13–18) who build things together. It's free, and you get help, friends and real prizes for shipping projects.",
    button: "Join Hack Club",
    href: "https://hackclub.com",
  },
} satisfies Record<string, Cta>;

export type CtaKey = keyof typeof ctas;

export const ctaKeys = Object.keys(ctas) as [CtaKey, ...CtaKey[]];

export const DEFAULT_CTA: CtaKey = "hackclub";

export function getCta(key: string): Cta {
  return (ctas as Record<string, Cta>)[key] ?? ctas[DEFAULT_CTA];
}
