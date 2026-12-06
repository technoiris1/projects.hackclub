import { authenticate, authenticateWrite, handle, json, readJson } from "@/lib/api";
import { createKey, listKeys } from "@/lib/keys";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  await authenticate(req, "admin");
  return json({ keys: await listKeys() });
});

// The plain key is in this response and nowhere else.
export const POST = handle(async (req) => {
  await authenticateWrite(req, "admin");
  const { key, info } = await createKey(await readJson(req));
  return json({ key, ...info }, 201);
});
