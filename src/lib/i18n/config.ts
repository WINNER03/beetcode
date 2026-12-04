// Locales the site is available in. Safe to import from server and client code.
export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "beet-locale";

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", fr: "Français" };
// For toLocaleDateString and friends
export const DATE_LOCALE: Record<Locale, string> = { en: "en-US", fr: "fr-FR" };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

/** Content written in every language, e.g. `{ en: "Day 1", fr: "Jour 1" }` */
export type Localized<T = string> = Record<Locale, T>;
