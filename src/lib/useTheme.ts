"use client";

import { useEffect, useState } from "react";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

export function currentTheme(): Theme {
  return typeof document !== "undefined" && document.documentElement.classList.contains("light") ? "light" : "dark";
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-switching"); // skip colour transitions so the whole page flips at once
  root.classList.toggle("light", theme === "light");
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
}

/** The current theme, updated live when the user flips the switch. */
export function useTheme(initial: Theme = "dark"): Theme {
  const [theme, set] = useState<Theme>(initial);
  useEffect(() => {
    set(currentTheme());
    const obs = new MutationObserver(() => set(currentTheme()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}
