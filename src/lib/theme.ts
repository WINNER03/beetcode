// Light / dark mode. The server reads the cookie and puts the class on <html>, so pages never flash
// the wrong theme. Every colour flips in globals.css; client code that CSS can't reach (the Monaco
// editor theme) uses the hooks in src/lib/useTheme.ts. Safe to import from server and client code.
export const THEME_COOKIE = "beet-theme";
export type Theme = "light" | "dark";
export const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";
