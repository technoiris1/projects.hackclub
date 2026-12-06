// The one place that defines the field rules. All API input is validated here.
import { z } from "zod";
import { ctaKeys, DEFAULT_CTA } from "./ctas";

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])$/;

// Slugs that would collide with a route of the site itself.
export const RESERVED_SLUGS = ["admin", "api", "covers", "fonts", "og", "search", "static"];

export const REPO_RE = /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100})$/;
export const REEL_RE = /^https:\/\/(?:www\.)?instagram\.com\/(reel|reels|p)\/([A-Za-z0-9_-]{5,40})\/?(?:\?[^\s#]*)?$/;
export const HANDLE_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
export const TAG_RE = /^[a-z0-9][a-z0-9 .+#-]{0,29}$/;

export const COVER_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const COVER_MAX_BYTES = 2 * 1024 * 1024;

export const SCOPES = ["write", "publish", "admin"] as const;
export type Scope = (typeof SCOPES)[number];

export const STATUSES = ["published", "pending", "hidden"] as const;
export type Status = (typeof STATUSES)[number];

const slug = z
  .string()
  .regex(SLUG_RE, "2-60 characters: lowercase letters, digits and dashes (no dash at the start or end)")
  .refine((s) => !RESERVED_SLUGS.includes(s), "This slug is reserved by the site");

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "Not a real date");

const httpsUrl = z
  .string()
  .max(500)
  .refine((s) => {
    try {
      return new URL(s).protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be an https:// URL");

const cover = z.strictObject({
  base64: z.string().min(1).max(Math.ceil((COVER_MAX_BYTES * 4) / 3) + 4, "Cover is larger than 2 MB"),
  type: z.enum(COVER_TYPES, "Cover type must be image/png, image/jpeg or image/webp"),
});

const fields = {
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(200),
  maker: z.string().regex(HANDLE_RE, "GitHub handle only, without @ (never a real name)"),
  repo_url: z.string().regex(REPO_RE, "Must look like https://github.com/<owner>/<repo>"),
  link_url: httpsUrl.nullable(),
  program: z.string().trim().min(1).max(80).nullable(),
  tags: z
    .array(z.string().regex(TAG_RE, "Tags are lowercase, up to 30 characters"))
    .max(8, "At most 8 tags")
    .refine((t) => new Set(t).size === t.length, "Tags must be unique"),
  reels: z
    .array(z.string().regex(REEL_RE, "Must be an instagram.com /reel/, /reels/ or /p/ URL"))
    .max(10, "At most 10 reels"),
  body_md: z.string().min(1).max(20000),
  posted_at: isoDate,
  cta: z.enum(ctaKeys, `Must be one of: ${ctaKeys.join(", ")}`),
};

export const createProjectSchema = z.strictObject({
  slug,
  title: fields.title,
  summary: fields.summary,
  maker: fields.maker,
  repo_url: fields.repo_url,
  link_url: fields.link_url.optional().default(null),
  program: fields.program.optional().default(null),
  tags: fields.tags.optional().default([]),
  reels: fields.reels.optional().default([]),
  body_md: fields.body_md,
  posted_at: fields.posted_at,
  cta: fields.cta.optional().default(DEFAULT_CTA),
  cover: cover.optional(),
});

export const updateProjectSchema = z
  .strictObject({
    title: fields.title.optional(),
    summary: fields.summary.optional(),
    maker: fields.maker.optional(),
    repo_url: fields.repo_url.optional(),
    link_url: fields.link_url.optional(),
    program: fields.program.optional(),
    tags: fields.tags.optional(),
    reels: fields.reels.optional(),
    body_md: fields.body_md.optional(),
    posted_at: fields.posted_at.optional(),
    cta: fields.cta.optional(),
    // null removes the cover
    cover: cover.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Send at least one field to change");

export const createKeySchema = z.strictObject({
  name: z.string().regex(/^[a-z0-9][a-z0-9_-]{1,39}$/, "2-40 characters: lowercase letters, digits, dashes, underscores"),
  scopes: z
    .array(z.enum(SCOPES, `Scopes are: ${SCOPES.join(", ")}`))
    .min(1, "Give at least one scope")
    .refine((s) => new Set(s).size === s.length, "Scopes must be unique"),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export type FieldErrors = Record<string, string[]>;

// Turns a ZodError into { field: [messages] }. Unknown fields are named individually.
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  const add = (key: string, message: string) => {
    (out[key] ??= []).push(message);
  };
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        const full = path ? `${path}.${key}` : key;
        add(full, full === "slug" ? "The slug can't be changed" : full === "status" ? "Status can't be set directly; use publish, hide or restore" : "Unknown field");
      }
    } else {
      add(path || "_", issue.message);
    }
  }
  return out;
}

// Reel helpers shared by the page and the schema.
export function parseReel(url: string): { kind: "reel" | "p"; code: string } | null {
  const m = REEL_RE.exec(url);
  if (!m || !m[2]) return null;
  return { kind: m[1] === "p" ? "p" : "reel", code: m[2] };
}

export function parseRepo(url: string): { owner: string; repo: string } | null {
  const m = REPO_RE.exec(url);
  if (!m || !m[1] || !m[2]) return null;
  return { owner: m[1], repo: m[2] };
}
