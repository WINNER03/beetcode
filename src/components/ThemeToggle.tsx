"use client";

import { setTheme, useTheme } from "@/lib/useTheme";
import type { Theme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n/client";

// Sun / moon switch in the header. The icon spins and swaps when you flip it.
export default function ThemeToggle({ initial }: { initial: Theme }) {
  const theme = useTheme(initial);
  const { t } = useI18n();
  const light = theme === "light";
  const label = light ? t.nav.darkMode : t.nav.lightMode;

  return (
    <button
      type="button"
      onClick={() => setTheme(light ? "dark" : "light")}
      title={label}
      aria-label={label}
      className="group relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-md border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
    >
      {/* Sun */}
      <svg
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"
        className={`absolute h-4 w-4 transition-all duration-500 ${light ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {/* Moon */}
      <svg
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        className={`absolute h-4 w-4 transition-all duration-500 ${light ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`}
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
