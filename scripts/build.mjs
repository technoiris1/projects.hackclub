// Bundles the CLI scripts into plain JavaScript next to their sources, so the deployed
// app can run them without dev dependencies: node scripts/migrate.js, scripts/key.js,
// scripts/seed.js. The .js files are build output and are not committed.
import { build } from "esbuild";

await build({
  entryPoints: ["scripts/migrate.ts", "scripts/key.ts", "scripts/seed.ts"],
  outdir: "scripts",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  external: ["sharp"],
  logLevel: "warning",
});
console.log("Built scripts/migrate.js, scripts/key.js, scripts/seed.js");
