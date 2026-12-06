"use client";

import { useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "./icons";

type Theme = "light" | "dark";

// Runs in <head> before first paint, so there is no flash. A saved choice wins;
// otherwise the device's own light/dark setting is used.
export const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem("theme", t);
  } catch {}
  listeners.forEach((l) => l());
}

const useTheme = () => useSyncExternalStore<Theme>(subscribe, read, () => "light");

export function ThemeToggle() {
  const theme = useTheme();
  return (
    <div className="tabs tabs-full" role="radiogroup" aria-label="Theme">
      {(["light", "dark"] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} className="tab" onClick={() => setTheme(t)}>
          {t === "light" ? <IconSun width={15} height={15} /> : <IconMoon width={15} height={15} />}
          {t === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}

// The small one in the phone top bar.
export function ThemeButton() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="icon-btn" aria-label={`Switch to ${next} mode`} onClick={() => setTheme(next)} suppressHydrationWarning>
      {theme === "dark" ? <IconSun width={17} height={17} /> : <IconMoon width={17} height={17} />}
    </button>
  );
}
