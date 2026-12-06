import sharp from "sharp";
import { getSql } from "@/lib/db";
import { createKey } from "@/lib/keys";
import type { Scope } from "@/lib/schema";

export async function resetDb(): Promise<void> {
  await getSql().unsafe("truncate rate_limits, covers, reel_covers, project_revisions, projects, api_keys cascade");
}

let n = 0;
export async function makeKey(...scopes: Scope[]): Promise<string> {
  const { key } = await createKey({ name: `test-${++n}-${scopes.join("-")}`, scopes });
  return key;
}

export function request(method: string, path: string, opts: { key?: string; body?: unknown; headers?: Record<string, string> } = {}): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: {
      ...(opts.key ? { Authorization: `Bearer ${opts.key}` } : {}),
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...opts.headers,
    },
    body: opts.body === undefined ? undefined : typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body),
  });
}

export const ctx = <P>(params: P) => ({ params: Promise.resolve(params) });

export function sample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    slug: "test-project",
    title: "Test Project",
    summary: "A project that exists only in the tests.",
    maker: "octocat",
    repo_url: "https://github.com/octocat/hello-world",
    tags: ["hardware", "risc-v"],
    reels: ["https://www.instagram.com/reel/Cabc123DEF_/"],
    body_md: "It is a test.\n\n## How it works\n\nIt works by being tested.",
    posted_at: "2026-12-01",
    ...overrides,
  };
}

export async function png(width = 1200, height = 1500): Promise<string> {
  const buf = await sharp({ create: { width, height, channels: 4, background: { r: 236, g: 55, b: 80, alpha: 1 } } })
    .png()
    .toBuffer();
  return buf.toString("base64");
}

// Random noise compresses badly, which exercises the 300 KB cap.
export async function noisyJpeg(width = 1100, height = 1400): Promise<string> {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.floor(Math.random() * 256);
  const buf = await sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 80 }).toBuffer();
  return buf.toString("base64");
}

export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const body = async (res: Response): Promise<Json> => (await res.json()) as Json;
