import { afterAll, vi } from "vitest";
import { testDatabaseUrl } from "./db-url";

process.env.DATABASE_URL = testDatabaseUrl().test;
process.env.SITE_URL = "https://projects.example.test";
delete process.env.GITHUB_TOKEN;

// Outside a running Next.js server there is no cache: read straight through and record revalidations.
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

afterAll(async () => {
  const { closeDb } = await import("@/lib/db");
  await closeDb();
});
