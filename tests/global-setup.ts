import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { testDatabaseUrl } from "./db-url";

export default async function setup() {
  const { base, test } = testDatabaseUrl();
  const admin = postgres(base, { max: 1, onnotice: () => {}, connect_timeout: 5 });
  try {
    await admin`select 1`;
  } catch {
    await admin.end({ timeout: 1 }).catch(() => {});
    throw new Error("Tests need Postgres. Start it with: docker compose up -d db   (and check DATABASE_URL in .env)");
  }
  await admin.unsafe("drop database if exists projects_test with (force)");
  await admin.unsafe("create database projects_test");
  await admin.end();

  const sql = postgres(test, { max: 1, onnotice: () => {} });
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
  await sql.end();
}
