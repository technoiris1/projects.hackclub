import { authenticateWrite, handle, json } from "@/lib/api";
import { revokeKey } from "@/lib/keys";

export const dynamic = "force-dynamic";

export const DELETE = handle<{ name: string }>(async (req, { name }) => {
  await authenticateWrite(req, "admin");
  return json({ key: await revokeKey(name) });
});
