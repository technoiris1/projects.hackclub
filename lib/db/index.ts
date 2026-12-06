import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

// One pool per process, created on first use so that `next build` never needs a database.
const g = globalThis as unknown as { __hcpSql?: postgres.Sql; __hcpDb?: Db };

export function getSql(): postgres.Sql {
  if (!g.__hcpSql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    g.__hcpSql = postgres(url, { max: 10, onnotice: () => {} });
  }
  return g.__hcpSql;
}

export function getDb(): Db {
  if (!g.__hcpDb) g.__hcpDb = drizzle(getSql(), { schema });
  return g.__hcpDb;
}

export async function closeDb(): Promise<void> {
  if (g.__hcpSql) await g.__hcpSql.end({ timeout: 5 });
  g.__hcpSql = undefined;
  g.__hcpDb = undefined;
}

export { schema };
