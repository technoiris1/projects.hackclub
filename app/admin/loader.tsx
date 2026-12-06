"use client";

import dynamic from "next/dynamic";

// The admin pages read the key from sessionStorage, so they only render in the browser.
const Admin = dynamic(() => import("./admin").then((m) => m.Admin), { ssr: false });
const Preview = dynamic(() => import("./preview").then((m) => m.Preview), { ssr: false });

export function AdminLoader(props: { view: "admin" } | { view: "preview"; slug: string }) {
  return props.view === "admin" ? <Admin /> : <Preview slug={props.slug} />;
}
