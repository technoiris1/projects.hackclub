"use client";

import dynamic from "next/dynamic";
import { Footer } from "@/components/footer";

// The admin pages read the key from sessionStorage, so they only render in the browser.
const Admin = dynamic(() => import("./admin").then((m) => m.Admin), { ssr: false });
const Preview = dynamic(() => import("./preview").then((m) => m.Preview), { ssr: false });

export function AdminLoader(props: { view: "admin" } | { view: "preview"; slug: string }) {
  return (
    <div className="main-col">
      {props.view === "admin" ? <Admin /> : <Preview slug={props.slug} />}
      <Footer />
    </div>
  );
}
