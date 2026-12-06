import type { Metadata } from "next";
import { AdminLoader } from "./loader";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminLoader view="admin" />;
}
