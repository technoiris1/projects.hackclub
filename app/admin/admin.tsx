"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, ApiFailure, clearKey, loadKey, saveKey } from "./client";

type Project = { slug: string; title: string; maker: string; status: string; posted_at: string; updated_at: string };
type Revision = { revision: number; action: string; key_name: string; created_at: string; snapshot: { title?: string; status?: string } };
type Key = { name: string; scopes: string[]; created_at: string; last_used_at: string | null; revoked_at: string | null };

const SCOPES = ["write", "publish", "admin"];
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "never");

export function Admin() {
  const [key, setKey] = useState(loadKey);
  const [draft, setDraft] = useState("");
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [keys, setKeys] = useState<Key[]>([]);
  const [revisions, setRevisions] = useState<Record<string, Revision[]>>({});
  const [message, setMessage] = useState("");
  const [newKey, setNewKey] = useState<{ name: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const signOut = useCallback((why = "") => {
    clearKey();
    setKey("");
    setProjects(null);
    setKeys([]);
    setRevisions({});
    setNewKey(null);
    setMessage(why);
  }, []);

  const refresh = useCallback(
    async (k: string) => {
      try {
        const [p, ks] = await Promise.all([
          api<{ projects: Project[] }>(k, "GET", "/api/projects?status=all"),
          api<{ keys: Key[] }>(k, "GET", "/api/keys"),
        ]);
        setProjects(p.projects);
        setKeys(ks.keys);
      } catch (e) {
        if (e instanceof ApiFailure && (e.status === 401 || e.status === 403)) {
          signOut(e.status === 401 ? "That key was not accepted." : "That key does not have the admin scope.");
        } else {
          setMessage(e instanceof Error ? e.message : "Could not load");
        }
      }
    },
    [signOut],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the API; state is set after the response arrives
    if (key) void refresh(key);
  }, [key, refresh]);

  const loadRevisions = async (slug: string) => {
    const r = await api<{ revisions: Revision[] }>(key, "GET", `/api/projects/${slug}/revisions`);
    setRevisions((all) => ({ ...all, [slug]: r.revisions }));
  };

  // Runs one change, then reloads everything so the page always shows what the server has.
  const act = async (label: string, fn: () => Promise<unknown>, slug?: string) => {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      setMessage(`${label}: done.`);
      await refresh(key);
      if (slug && revisions[slug]) await loadRevisions(slug);
    } catch (e) {
      setMessage(`${label} failed: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(false);
    }
  };

  if (!key) {
    return (
      <main className="admin">
        <h1>Admin</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const k = draft.trim();
            if (!k) return;
            saveKey(k);
            setDraft("");
            setMessage("");
            setKey(k);
          }}
        >
          <label htmlFor="admin-key">Admin API key</label>
          <input id="admin-key" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" size={34} />
          <button type="submit">Continue</button>
        </form>
        <p className="muted" style={{ marginTop: 10 }}>
          The key is kept in this tab only and is forgotten when the tab closes.
        </p>
        {message && <p className="notice">{message}</p>}
      </main>
    );
  }

  const pending = (projects ?? []).filter((p) => p.status === "pending");

  return (
    <main className="admin">
      <div className="row">
        <h1>Admin</h1>
        <button type="button" onClick={() => signOut()}>
          Forget key
        </button>
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {newKey && (
        <p className="notice">
          New key <strong>{newKey.name}</strong>. Copy it now, it is not shown again:
          <br />
          <code>{newKey.key}</code>
        </p>
      )}

      <h2>Pending ({pending.length})</h2>
      {projects === null ? (
        <p className="muted">Loading…</p>
      ) : pending.length === 0 ? (
        <p className="muted">Nothing is waiting to be published.</p>
      ) : (
        <div className="admin-scroll">
          <table>
            <tbody>
              {pending.map((p) => (
                <tr key={p.slug}>
                  <td>
                    <strong>{p.title}</strong> <span className="muted">/{p.slug} · @{p.maker}</span>
                  </td>
                  <td>
                    <Link href={`/admin/preview/${p.slug}`}>Preview</Link>
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(`Publish ${p.slug}`, () => api(key, "POST", `/api/projects/${p.slug}/publish`), p.slug)}
                    >
                      Publish
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>All projects ({projects?.length ?? 0})</h2>
      {projects !== null && projects.length === 0 && <p className="muted">No projects yet.</p>}
      {projects !== null && projects.length > 0 && (
        <div className="admin-scroll">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Posted</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.slug}>
                  <td>
                    {p.status === "published" ? <Link href={`/${p.slug}`}>{p.title}</Link> : <Link href={`/admin/preview/${p.slug}`}>{p.title}</Link>}{" "}
                    <span className="muted">/{p.slug}</span>
                    <details
                      onToggle={(e) => {
                        if (e.currentTarget.open && !revisions[p.slug]) void loadRevisions(p.slug).catch(() => setMessage("Could not load revisions"));
                      }}
                    >
                      <summary>Revisions</summary>
                      {!revisions[p.slug] ? (
                        <p className="muted">Loading…</p>
                      ) : (
                        <table>
                          <tbody>
                            {revisions[p.slug]!.map((r) => (
                              <tr key={r.revision}>
                                <td>#{r.revision}</td>
                                <td>{r.action}</td>
                                <td className="muted">
                                  {r.action === "create" ? "as created" : "before this change"}: “{r.snapshot.title}”, {r.snapshot.status}
                                </td>
                                <td className="muted">
                                  {r.key_name}, {when(r.created_at)}
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => {
                                      if (!window.confirm(`Put ${p.slug} back to the state saved in revision #${r.revision}?`)) return;
                                      void act(`Restore ${p.slug} to #${r.revision}`, () => api(key, "POST", `/api/projects/${p.slug}/restore/${r.revision}`), p.slug);
                                    }}
                                  >
                                    Restore
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </details>
                  </td>
                  <td>{p.status}</td>
                  <td>{p.posted_at}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busy || p.status === "hidden"}
                      onClick={() => {
                        if (!window.confirm(`Hide ${p.slug}? It disappears from the site; Restore brings it back.`)) return;
                        void act(`Hide ${p.slug}`, () => api(key, "DELETE", `/api/projects/${p.slug}`), p.slug);
                      }}
                    >
                      Hide
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>API keys</h2>
      <div className="admin-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Scopes</th>
              <th>Last used</th>
              <th>Revoked</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.name}>
                <td>{k.name}</td>
                <td>{k.scopes.join(", ")}</td>
                <td>{when(k.last_used_at)}</td>
                <td>{k.revoked_at ? when(k.revoked_at) : "no"}</td>
                <td>
                  <button
                    type="button"
                    disabled={busy || !!k.revoked_at}
                    onClick={() => {
                      if (!window.confirm(`Revoke the key "${k.name}"? This can't be undone.`)) return;
                      void act(`Revoke ${k.name}`, () => api(key, "DELETE", `/api/keys/${encodeURIComponent(k.name)}`));
                    }}
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const name = String(data.get("name") ?? "").trim();
          const scopes = SCOPES.filter((s) => data.get(s));
          setNewKey(null);
          void act(`Create key ${name}`, async () => {
            const made = await api<{ key: string; name: string }>(key, "POST", "/api/keys", { name, scopes });
            setNewKey({ name: made.name, key: made.key });
            form.reset();
          });
        }}
      >
        <label htmlFor="key-name">New key</label>
        <input id="key-name" name="name" type="text" placeholder="name, e.g. reel-agent" required autoComplete="off" />
        {SCOPES.map((s) => (
          <label key={s}>
            <input type="checkbox" name={s} defaultChecked={s === "write"} /> {s}
          </label>
        ))}
        <button type="submit" disabled={busy}>
          Create key
        </button>
      </form>
    </main>
  );
}
