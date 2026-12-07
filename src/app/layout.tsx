import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import UserMenu from "@/components/UserMenu";
import { avatarUrl, avatarInitial } from "@/lib/avatar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beetcode",
  description: "100 curated coding problems. Pick up right where you left off.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { locale, t } = await getI18n();

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <I18nProvider locale={locale}>
          <header className="flex h-14 items-center justify-between border-b border-zinc-800 px-5">
            <div className="flex items-center gap-6">
              <Link href="/" className="text-lg font-semibold">
                <span className="text-rose-500">Beet</span>code
              </Link>
              <Link href="/problems" className="text-sm font-medium text-zinc-400 hover:text-zinc-100">
                {t.nav.problems}
              </Link>
              <Link href="/learn" className="text-sm font-medium text-zinc-400 hover:text-zinc-100">
                {t.nav.learn}
              </Link>
              <Link href="/bootcamp" className="text-sm font-medium text-zinc-400 hover:text-zinc-100">
                {t.nav.bootcamp}
              </Link>
            </div>
            <nav className="flex items-center gap-4 text-sm text-zinc-400">
              <LanguageSwitcher />
              {user ? (
                <UserMenu email={user.email ?? ""} avatar={avatarUrl(user)} initial={avatarInitial(user)} />
              ) : (
                <Link href="/login" className="rounded-md bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-500">
                  {t.nav.signIn}
                </Link>
              )}
            </nav>
          </header>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
