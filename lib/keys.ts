import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "./db";
import { apiKeys, type ApiKeyRow } from "./db/schema";
import { ApiError } from "./errors";
import { createKeySchema, fieldErrors, type Scope } from "./schema";

export const KEY_PREFIX = "hcp_";

export function generateKey(): string {
  return KEY_PREFIX + randomBytes(32).toString("base64url");
}

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export type Actor = { id: string | null; name: string; scopes: string[] };

export type PublicKey = {
  name: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

function publicKey(row: ApiKeyRow): PublicKey {
  return {
    name: row.name,
    scopes: row.scopes,
    created_at: row.created_at.toISOString(),
    last_used_at: row.last_used_at?.toISOString() ?? null,
    revoked_at: row.revoked_at?.toISOString() ?? null,
  };
}

// Returns the plain key exactly once. Only its SHA-256 hash is stored.
export async function createKey(input: unknown): Promise<{ key: string; info: PublicKey }> {
  const parsed = createKeySchema.safeParse(input);
  if (!parsed.success) throw new ApiError(400, "validation", "Invalid key", fieldErrors(parsed.error));
  const key = generateKey();
  const rows = await getDb()
    .insert(apiKeys)
    .values({ name: parsed.data.name, hash: hashKey(key), scopes: parsed.data.scopes })
    .onConflictDoNothing({ target: apiKeys.name })
    .returning();
  const row = rows[0];
  if (!row) throw new ApiError(409, "conflict", `A key named "${parsed.data.name}" already exists (revoked names can't be reused)`);
  return { key, info: publicKey(row) };
}

export async function revokeKey(name: string): Promise<PublicKey> {
  const rows = await getDb()
    .update(apiKeys)
    .set({ revoked_at: sql`now()` })
    .where(and(eq(apiKeys.name, name), isNull(apiKeys.revoked_at)))
    .returning();
  const row = rows[0];
  if (row) return publicKey(row);
  const existing = await getDb().select().from(apiKeys).where(eq(apiKeys.name, name));
  if (existing[0]) return publicKey(existing[0]); // already revoked
  throw new ApiError(404, "not_found", "Key not found");
}

export async function listKeys(): Promise<PublicKey[]> {
  const rows = await getDb().select().from(apiKeys).orderBy(asc(apiKeys.created_at));
  return rows.map(publicKey);
}

// Looks a presented key up by its hash. Returns null for unknown or revoked keys.
export async function verifyKey(presented: string): Promise<Actor | null> {
  if (!presented.startsWith(KEY_PREFIX) || presented.length > 200) return null;
  const hash = hashKey(presented);
  const rows = await getDb().select().from(apiKeys).where(eq(apiKeys.hash, hash));
  const row = rows[0];
  if (!row) return null;
  const a = Buffer.from(row.hash, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (row.revoked_at) return null;
  await getDb().update(apiKeys).set({ last_used_at: sql`now()` }).where(eq(apiKeys.id, row.id));
  return { id: row.id, name: row.name, scopes: row.scopes };
}

export function hasScope(actor: Actor, scope: Scope): boolean {
  return actor.scopes.includes(scope);
}
