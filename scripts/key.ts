// API key management.
//   npm run key -- create <name> <scopes...>   prints the key once
//   npm run key -- revoke <name>
//   npm run key -- list
// On the server (after a build): node scripts/key.js create <name> <scopes...>
import "./env";
import { closeDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { createKey, listKeys, revokeKey } from "@/lib/keys";
import { SCOPES } from "@/lib/schema";

const usage = `Usage:
  key create <name> <scopes...>   scopes: ${SCOPES.join(", ")}
  key revoke <name>
  key list`;

async function main(): Promise<number> {
  const [cmd, name, ...scopes] = process.argv.slice(2);
  if (cmd === "create" && name) {
    const { key, info } = await createKey({ name, scopes });
    console.log(`Created key "${info.name}" with scopes: ${info.scopes.join(", ")}`);
    console.log("");
    console.log(`  ${key}`);
    console.log("");
    console.log("This is the only time the key is shown. Store it somewhere safe.");
    return 0;
  }
  if (cmd === "revoke" && name) {
    const info = await revokeKey(name);
    console.log(`Revoked "${info.name}" (${info.revoked_at})`);
    return 0;
  }
  if (cmd === "list") {
    const keys = await listKeys();
    if (keys.length === 0) console.log("No keys yet.");
    for (const k of keys) {
      const state = k.revoked_at ? `revoked ${k.revoked_at.slice(0, 10)}` : "active";
      console.log(`${k.name.padEnd(24)} ${k.scopes.join(",").padEnd(22)} last used ${k.last_used_at?.slice(0, 16) ?? "never"}  ${state}`);
    }
    return 0;
  }
  console.error(usage);
  return 1;
}

main()
  .catch((e) => {
    if (e instanceof ApiError) {
      console.error(e.message);
      for (const [field, messages] of Object.entries(e.fields ?? {})) console.error(`  ${field}: ${messages.join("; ")}`);
    } else {
      console.error(e instanceof Error ? e.message : e);
    }
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exit(code);
  });
