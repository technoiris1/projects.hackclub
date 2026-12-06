"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Every page opens at the top: no remembered scroll position on reload, back or forward.
// The script in app/layout.tsx turns off the browser's own scroll restoring.
export function FreshStart() {
  const pathname = usePathname();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
