"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { DATE_LOCALE } from "@/lib/i18n/config";

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Month calendar of the days you had an accepted submission, plus streaks.
// Days are worked out in the browser so they follow your own time zone.
export default function ActivityCalendar({ solvedAt, signedIn }: { solvedAt: string[]; signedIn: boolean }) {
  const { locale, t } = useI18n();
  const [today, setToday] = useState<Date | null>(null);
  const [offset, setOffset] = useState(0); // months away from the current month
  useEffect(() => setToday(new Date()), []);

  const active = useMemo(() => new Set(solvedAt.map((t) => dayKey(new Date(t)))), [solvedAt]);

  const { current, best } = useMemo(() => {
    if (!today) return { current: 0, best: 0 };
    let current = 0;
    // A streak still counts if today has no solve yet
    let d = active.has(dayKey(today)) ? today : addDays(today, -1);
    while (active.has(dayKey(d))) { current++; d = addDays(d, -1); }

    let best = 0;
    for (const t of solvedAt) {
      const start = new Date(t);
      if (active.has(dayKey(addDays(start, -1)))) continue; // not the first day of a run
      let run = 0;
      for (let x = start; active.has(dayKey(x)); x = addDays(x, 1)) run++;
      best = Math.max(best, run);
    }
    return { current, best };
  }, [today, active, solvedAt]);

  if (!today) return <div className="h-96 rounded-2xl border border-zinc-800 bg-zinc-900" />;

  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(first.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];
  const solvedThisMonth = cells.filter((d) => d && active.has(dayKey(d))).length;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex items-center justify-between">
        <button onClick={() => setOffset(offset - 1)} aria-label={t.calendar.prev} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <span className="font-semibold">{first.toLocaleDateString(DATE_LOCALE[locale], { month: "long", year: "numeric" })}</span>
        <button
          onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label={t.calendar.next}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>

      <p className="mt-4 flex items-baseline justify-between">
        <span className="font-semibold">{offset === 0 ? t.calendar.day(today.getDate()) : " "}</span>
        <span className="font-mono text-xs text-zinc-400">
          {signedIn ? t.calendar.activeDays(solvedThisMonth) : t.calendar.signIn}
        </span>
      </p>

      <div className="mt-4 grid grid-cols-7 gap-y-2 text-center">
        {t.calendar.weekdays.map((d, i) => (
          <span key={i} className="pb-1 font-mono text-xs text-zinc-500">{d}</span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const isToday = dayKey(d) === dayKey(today);
          const done = active.has(dayKey(d));
          const future = d > today;
          return (
            <span key={i} className="flex justify-center">
              <span
                title={done ? t.calendar.solvedOn : undefined}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm ${
                  done ? "bg-rose-600 font-semibold text-white"
                    : isToday ? "border-2 border-rose-500 font-semibold"
                    : future ? "text-zinc-600"
                    : "border border-dashed border-zinc-700 text-zinc-400"
                }`}
              >
                {d.getDate()}
              </span>
            </span>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Streak label={t.calendar.current} value={t.calendar.days(current)} days={current} />
        <Streak label={t.calendar.best} value={t.calendar.days(best)} days={best} />
      </div>
    </div>
  );
}

function Streak({ label, value, days }: { label: string; value: string; days: number }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
      <p className="text-xs text-zinc-400">{label}</p>
      <p className="mt-1 text-lg font-bold">
        <span className={days ? "text-rose-500" : "text-zinc-600"}>●</span> {value}
      </p>
    </div>
  );
}
