"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";
import { DATE_LOCALE } from "@/lib/i18n/config";
import { clock } from "@/lib/compete";
import type { Daily } from "@/lib/daily";

const diffColor: Record<string, string> = {
  easy: "text-emerald-400 bg-emerald-400/10",
  medium: "text-amber-400 bg-amber-400/10",
  hard: "text-red-400 bg-red-400/10",
};

// Today's problem with a countdown to the next one, and the visitor's streak.
export default function DailyCard({ daily, signedIn }: { daily: Daily; signedIn: boolean }) {
  const { locale, t } = useI18n();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const p = daily.problem;
  if (!p) return null;
  const me = daily.me;
  const left = now == null ? null : new Date(daily.ends_at).getTime() - now;
  const date = new Date(daily.day + "T00:00:00Z").toLocaleDateString(DATE_LOCALE[locale], { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <div className="beet-daily relative overflow-hidden rounded-2xl p-[1px]">
      <div className="relative h-full rounded-[15px] bg-zinc-950/90 p-5 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-rose-400">
            <CalendarIcon /> {t.daily.label} · {date}
          </span>
          <span className="font-mono text-zinc-500">{left != null && left > 0 ? t.daily.newIn(clock(left)) : " "}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{p.title}</p>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs ${diffColor[p.difficulty]}`}>
              {t.difficulty[p.difficulty]}
            </span>
          </div>
          <Link
            href={`/problems/${p.slug}`}
            className={`shrink-0 rounded-md px-4 py-2 text-sm font-medium transition-all hover:-translate-y-0.5 ${
              me?.solved_today ? "border border-zinc-700 text-zinc-200 hover:border-zinc-500" : "bg-rose-600 text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500"
            }`}
          >
            {me?.solved_today ? t.daily.solveAgain : `${t.daily.solve} →`}
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-800 pt-3 text-sm">
          {!signedIn || !me ? (
            <Link href="/login?next=/" className="text-zinc-400 hover:text-zinc-100">{t.daily.signIn} →</Link>
          ) : (
            <>
              <span className={`flex items-center gap-1 font-semibold ${me.streak ? "text-orange-400" : "text-zinc-500"}`}>
                <span className={me.solved_today ? "beet-flame" : "opacity-60 grayscale"} aria-hidden="true">🔥</span>
                {t.daily.streak(me.streak)}
              </span>
              <span className="text-zinc-400">
                {me.solved_today ? <><span className="text-emerald-400">✓ {t.daily.completed}.</span> {t.daily.doneToday}</>
                  : me.streak ? t.daily.keepStreak(me.streak) : t.daily.startStreak}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}
