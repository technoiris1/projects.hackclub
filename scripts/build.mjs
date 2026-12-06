// Bundles the CLI scripts into single files so they run inside the standalone
// container image (node scripts/migrate.js, scripts/key.js, scripts/seed.js).
import { build } from "esbuild";

await build({
  entryPoints: ["scripts/migrate.ts", "scripts/key.ts", "scripts/seed.ts"],
  outdir: ".build/scripts",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  external: ["sharp"],
  logLevel: "warning",
});
console.log("Built .build/scripts");
