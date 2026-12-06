// Shared plumbing for the route handlers.
import { revalidateTag } from "next/cache";
import { projectTag, TAG_PROJECTS } from "./data";
import { ApiError } from "./errors";
import { hasScope, verifyKey, type Actor } from "./keys";
import { countWrite } from "./ratelimit";
import type { Scope } from "./schema";

const MAX_BODY_BYTES = 4 * 1024 * 1024; // a 2 MB cover is about 2.7 MB of base64

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function errorResponse(e: unknown): Response {
  if (e instanceof ApiError) {
    return json(
      { error: { code: e.code, message: e.message, ...(e.fields ? { fields: e.fields } : {}) } },
      e.status,
      e.status === 401 ? { "WWW-Authenticate": "Bearer" } : {},
    );
  }
  // Never log request headers or bodies here: they can hold keys.
  console.error("API error:", e instanceof Error ? (e.stack ?? e.message) : "unknown error");
  return json({ error: { code: "internal", message: "Something went wrong" } }, 500);
}

function bearer(req: Request): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  return m?.[1] ?? null;
}

export async function optionalActor(req: Request): Promise<Actor | null> {
  const key = bearer(req);
  return key ? verifyKey(key) : null;
}

// 401 for a missing, unknown or revoked key; 403 when the key lacks the scope.
export async function authenticate(req: Request, scope: Scope): Promise<Actor> {
  const key = bearer(req);
  const actor = key ? await verifyKey(key) : null;
  if (!actor) throw new ApiError(401, "unauthorized", "Missing, unknown or revoked API key");
  if (!hasScope(actor, scope)) throw new ApiError(403, "forbidden", `This key lacks the "${scope}" scope`);
  return actor;
}

// For every endpoint that changes something: check the key, then count the write.
export async function authenticateWrite(req: Request, scope: Scope): Promise<Actor> {
  const actor = await authenticate(req, scope);
  await countWrite(actor);
  return actor;
}

export async function readJson(req: Request): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) throw new ApiError(413, "too_large", "Request body is too large (4 MB limit)");
  const text = await req.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new ApiError(413, "too_large", "Request body is too large (4 MB limit)");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, "bad_json", "The request body is not valid JSON");
  }
}

// expire: 0 means stale content is never served: the next request reads fresh data.
export function touched(slug?: string): void {
  revalidateTag(TAG_PROJECTS, { expire: 0 });
  if (slug) revalidateTag(projectTag(slug), { expire: 0 });
}

export type Ctx<P> = { params: Promise<P> };

export function handle<P>(fn: (req: Request, params: P) => Promise<Response>) {
  return async (req: Request, ctx: Ctx<P>): Promise<Response> => {
    try {
      return await fn(req, await ctx.params);
    } catch (e) {
      return errorResponse(e);
    }
  };
}
