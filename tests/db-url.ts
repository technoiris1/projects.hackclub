import { existsSync } from "node:fs";

// Tests run against a separate "projects_test" database on the same server as
// DATABASE_URL (by default the Postgres from docker-compose), never the real one.
export function testDatabaseUrl(): { base: string; test: string } {
  if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
  const base = process.env.TEST_DATABASE_SERVER_URL ?? process.env.DATABASE_URL ?? "postgres://projects:projects@localhost:54329/projects";
  const url = new URL(base);
  url.pathname = "/projects_test";
  return { base, test: url.toString() };
}
