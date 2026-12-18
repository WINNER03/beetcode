import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import UserMenu from "@/components/UserMenu";
import { avatarUrl, avatarInitial } from "@/lib/avatar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import SiteFooter from "@/components/SiteFooter";
import ThemeToggle from "@/components/ThemeToggle";
import BackgroundFX from "@/components/BackgroundFX";
import StreakFlame from "@/components/daily/StreakFlame";
import { getDaily } from "@/lib/daily";
import { THEME_COOKIE, isTheme } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beetcode",
  description: "100 curated coding problems. Pick up right where you left off.",
  openGraph: { siteName: "Beetcode", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { locale, t } = await getI18n();
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(saved) ? saved : "dark";
  const [daily, handle] = user
    ? await Promise.all([getDaily(supabase), supabase.from("profiles").select("username").maybeSingle()])
    : [null, null];
  const username = (handle?.data as { username: string } | null)?.username ?? null;

  const navLinks = [
    { href: "/problems", label: t.nav.problems },
    { href: "/interview", label: t.nav.interview },
    { href: "/roadmap", label: t.nav.roadmap },
    { href: "/learn", label: t.nav.learn },
    { href: "/compete", label: t.nav.compete },
    { href: "/community", label: t.nav.community },
    { href: "/system-design", label: t.nav.systemDesign },
    { href: "/bootcamp", label: t.nav.bootcamp },
  ].map((l) => (
    <Link key={l.href} href={l.href} className="beet-navlink text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100">
      {l.label}
    </Link>
  ));

  return (
    <html lang={locale} className={theme} style={{ colorScheme: theme }}>
      <body className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 antialiased">
        <BackgroundFX />
        <I18nProvider locale={locale}>
          <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md">
            <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-6">
                <Link href="/" className="flex shrink-0 items-center gap-1.5 text-lg font-semibold">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
                  <img src="/beetcode-logo.svg" alt="" width={26} height={26} className="h-[26px] w-[26px]" />
                  <span><span className="text-rose-500">Beet</span>code</span>
                </Link>
                <div className="hidden items-center gap-5 lg:flex">{navLinks}</div>
              </div>
              <nav className="flex shrink-0 items-center gap-3 text-sm text-zinc-400 sm:gap-4">
                {daily?.me && (
                  <StreakFlame streak={daily.me.streak} done={daily.me.solved_today} title={t.daily.flameTitle(daily.me.streak, daily.me.solved_today)} />
                )}
                <ThemeToggle initial={theme} />
                <LanguageSwitcher />
                {user ? (
                  <UserMenu username={username} email={user.email ?? ""} avatar={avatarUrl(user)} initial={avatarInitial(user)} />
                ) : (
                  <Link href="/login" className="whitespace-nowrap rounded-md bg-rose-600 px-3 py-1.5 text-white transition-colors hover:bg-rose-500">
                    {t.nav.signIn}
                  </Link>
                )}
              </nav>
            </div>
            {/* Phones: the section links get their own row instead of pushing the buttons off screen */}
            <div className="flex gap-6 overflow-x-auto whitespace-nowrap border-t border-zinc-900 px-4 py-2.5 lg:hidden">{navLinks}</div>
          </header>
          {/* Grows to fill the screen so the footer stays at the bottom of short pages */}
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
