// Applies pending migrations from drizzle/. Safe to run on every start: applied
// migrations are recorded in the database and skipped, and an advisory lock stops
// two starts from migrating at the same time.
import "./env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const LOCK_ID = 4827193;

async function connect(): Promise<postgres.Sql> {
  // The database can take a moment to accept connections when everything starts together.
  for (let attempt = 1; ; attempt++) {
    const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
    try {
      await sql`select 1`;
      return sql;
    } catch (e) {
      await sql.end({ timeout: 1 }).catch(() => {});
      if (attempt >= 15) throw e;
      console.log(`migrate: database not ready, retrying (${attempt}/15)`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function main() {
  const sql = await connect();
  try {
    await sql`select pg_advisory_lock(${LOCK_ID})`;
    await migrate(drizzle(sql), { migrationsFolder: process.env.MIGRATIONS_DIR ?? "./drizzle" });
    await sql`select pg_advisory_unlock(${LOCK_ID})`;
    console.log("migrate: database is up to date");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((e) => {
  console.error("migrate: failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
