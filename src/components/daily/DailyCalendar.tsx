"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { DATE_LOCALE } from "@/lib/i18n/config";

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

// Month view of the days the daily challenge was completed. Uses UTC days, like the challenge itself.
export default function DailyCalendar({ days, today }: { days: string[]; today: string }) {
  const { locale, t } = useI18n();
  const done = useMemo(() => new Set(days), [days]);
  const [ty, tm] = today.split("-").map(Number);
  const [offset, setOffset] = useState(0);

  const first = new Date(Date.UTC(ty, tm - 1 + offset, 1));
  const y = first.getUTCFullYear(), m = first.getUTCMonth();
  const lead = first.getUTCDay();
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const title = first.toLocaleDateString(DATE_LOCALE[locale], { month: "long", year: "numeric", timeZone: "UTC" });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(DATE_LOCALE[locale], { weekday: "narrow", timeZone: "UTC" }));
  const inMonth = days.filter((d) => d.startsWith(iso(y, m, 1).slice(0, 7))).length;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex items-center justify-between">
        <button onClick={() => setOffset((o) => o - 1)} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100" aria-label="Previous month">‹</button>
        <div className="text-center">
          <p className="font-semibold capitalize">{title}</p>
          <p className="text-xs text-zinc-500">{t.achievements.days(inMonth)}</p>
        </div>
        <button onClick={() => setOffset((o) => Math.min(0, o + 1))} disabled={offset === 0}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30" aria-label="Next month">›</button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs">
        {weekdays.map((w, i) => <span key={i} className="pb-1 text-zinc-500">{w}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={"x" + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = iso(y, m, i + 1);
          const isDone = done.has(d), isToday = d === today, future = d > today;
          return (
            <span
              key={d}
              className={`flex aspect-square items-center justify-center rounded-full ${
                isDone ? "bg-gradient-to-br from-rose-500 to-orange-500 font-semibold text-white shadow shadow-rose-600/30"
                  : isToday ? "border-2 border-rose-500 text-zinc-100"
                  : future ? "text-zinc-700" : "border border-dashed border-zinc-800 text-zinc-500"
              }`}
            >
              {isDone ? "🔥" : i + 1}
            </span>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-zinc-500">{t.achievements.calendarHelp}</p>
    </div>
  );
}
