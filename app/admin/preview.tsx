"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectView, RepoBar, type ViewProject } from "@/components/project-view";
import { api, loadKey } from "./client";

type Loaded = ViewProject & { slug: string; status: string };

// Shows a project of any status exactly as the public page would, minus the live GitHub numbers.
export function Preview({ slug }: { slug: string }) {
  const [project, setProject] = useState<Loaded | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const key = loadKey();
    if (!key) return;
    api<{ project: Loaded }>(key, "GET", `/api/projects/${encodeURIComponent(slug)}`)
      .then((r) => setProject(r.project))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load"));
  }, [slug]);

  if (!loadKey() || error || !project) {
    return (
      <main className="admin">
        <h1>Preview</h1>
        <p className="notice">{!loadKey() ? "Enter your admin key first." : error || "Loading…"}</p>
        <p style={{ marginTop: 12 }}>
          <Link href="/admin">Back to admin</Link>
        </p>
      </main>
    );
  }

  return (
    <>
      <div className="preview-banner">
        Preview of /{project.slug} ({project.status}). <Link href="/admin">Back to admin</Link>
      </div>
      <div className="content">
        <RepoBar repoUrl={project.repo_url} info={null} />
        <ProjectView project={project} />
      </div>
    </>
  );
}
