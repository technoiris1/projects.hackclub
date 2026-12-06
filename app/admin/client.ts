// The admin pages call the same public API as everyone else.
// The key lives in sessionStorage only: it is gone when the tab closes.
const STORAGE = "hcp_admin_key";

export const loadKey = (): string => sessionStorage.getItem(STORAGE) ?? "";
export const saveKey = (key: string): void => sessionStorage.setItem(STORAGE, key);
export const clearKey = (): void => sessionStorage.removeItem(STORAGE);

export class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(key: string, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; fields?: Record<string, string[]> } };
  if (!res.ok) {
    const fields = Object.entries(data.error?.fields ?? {})
      .map(([f, m]) => `${f}: ${m.join("; ")}`)
      .join(" · ");
    throw new ApiFailure(res.status, [data.error?.message ?? `Request failed (${res.status})`, fields].filter(Boolean).join(" · "));
  }
  return data as T;
}
