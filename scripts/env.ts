// Loads .env for the CLI scripts when DATABASE_URL isn't already set (local development).
import { existsSync } from "node:fs";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  process.loadEnvFile(".env");
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env, or export it.");
  process.exit(1);
}
