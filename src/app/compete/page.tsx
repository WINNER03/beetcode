import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.compete} · Beetcode` };
}

const ICONS = {
  leaderboard: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  assessment: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  versus: "M14.5 4.5 20 4l-.5 5.5L9 20l-5-5L14.5 4.5ZM5 14l5 5M3 21l3-3",
} as const;

export default async function Compete() {
  const { t } = await getI18n();
  const c = t.compete;
  const cards = [
    { id: "leaderboard", href: "/compete/leaderboard", ...c.cards.leaderboard },
    { id: "assessment", href: "/compete/assessment", ...c.cards.assessment },
    { id: "versus", href: "/compete/versus", ...c.cards.versus },
  ] as const;

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{c.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{c.title}</h1>
        <p className="mt-3 text-zinc-400">{c.intro}</p>
      </header>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.id} href={card.href} className="beet-lift group flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-rose-500/60">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
                <path d={ICONS[card.id]} />
              </svg>
            </span>
            <h2 className="mt-4 text-lg font-semibold">{card.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-400">{card.text}</p>
            <span className="mt-5 text-sm font-medium text-rose-400 group-hover:text-rose-300">{c.cards.open} →</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
