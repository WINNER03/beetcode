"use client";

import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_COOKIE, LOCALE_NAMES, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

// EN | FR toggle. Saves the choice in a cookie for a year and re-renders the page on the server.
export default function LanguageSwitcher() {
  const router = useRouter();
  const { locale, t } = useI18n();

  const pick = (l: Locale) => {
    if (l === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };

  return (
    <div className="flex rounded-md border border-zinc-800 p-0.5 text-xs font-medium" role="group" aria-label={t.nav.language}>
      {LOCALES.map((l) => (
        <button
          key={l}
          onClick={() => pick(l)}
          lang={l}
          title={LOCALE_NAMES[l]}
          aria-pressed={l === locale}
          className={`rounded px-2 py-1 uppercase ${l === locale ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
