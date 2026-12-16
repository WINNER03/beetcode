"use client";

// A year of submissions, one square per UTC day. Each month is its own block of week columns
// with its name underneath; the menu switches between the past year and any calendar year.
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";
import { DATE_LOCALE } from "@/lib/i18n/config";

type Props = { handle: string; initial: Record<string, number>; years: number[]; longestStreak: number };
type Cell = { day: string; n: number } | null;

const DAY = 864e5;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
const FILL = ["bg-zinc-800", "bg-rose-500/30", "bg-rose-500/55", "bg-rose-500/80", "bg-rose-500"];

// Month blocks between two UTC dates (inclusive): weeks as columns, Sunday at the top.
function buildMonths(start: Date, end: Date, activity: Record<string, number>) {
  const months: { key: string; date: Date; weeks: Cell[][] }[] = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY) {
    const d = new Date(t);
    const key = iso(d).slice(0, 7);
    let m = months[months.length - 1];
    if (!m || m.key !== key) {
      m = { key, date: d, weeks: [Array(7).fill(null)] };
      months.push(m);
    } else if (d.getUTCDay() === 0) {
      m.weeks.push(Array(7).fill(null));
    }
    m.weeks[m.weeks.length - 1][d.getUTCDay()] = { day: iso(d), n: activity[iso(d)] ?? 0 };
  }
  return months;
}

export default function Heatmap({ handle, initial, years, longestStreak }: Props) {
  const { t, locale } = useI18n();
  const p = t.profile;
  const [year, setYear] = useState<number | null>(null); // null = past year
  const [cache, setCache] = useState<Record<string, Record<string, number>>>({ current: initial });
  const [loading, setLoading] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const activity = useMemo(() => cache[year ?? "current"] ?? {}, [cache, year]);

  async function pick(value: string) {
    const y = value === "current" ? null : Number(value);
    setYear(y);
    if (cache[value]) return;
    setLoading(true);
    const { data } = await createClient().rpc("profile_activity", { handle, yr: y });
    setCache((c) => ({ ...c, [value]: (data as Record<string, number>) ?? {} }));
    setLoading(false);
  }

  const months = useMemo(() => {
    const today = new Date(iso(new Date()) + "T00:00:00Z");
    if (year === null) return buildMonths(new Date(today.getTime() - 364 * DAY), today, activity);
    const end = new Date(Date.UTC(year, 11, 31));
    return buildMonths(new Date(Date.UTC(year, 0, 1)), end > today ? today : end, activity);
  }, [year, activity]);

  // On narrow screens, start scrolled to the most recent month
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth; }, [months]);

  const total = Object.values(activity).reduce((a, b) => a + b, 0);
  const active = Object.values(activity).filter((n) => n > 0).length;
  const dateLocale = DATE_LOCALE[locale];
  const fmt = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString(dateLocale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const monthName = (d: Date) => d.toLocaleDateString(dateLocale, { month: "short", timeZone: "UTC" });


  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg">
            <span className="text-2xl font-bold">{total}</span>{" "}
            <span className="text-zinc-300">{(year === null ? p.submissionsYear(total) : p.submissionsIn(total, year)).replace(/^\d+\s*/, "")}</span>
          </p>
          <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-500">
            <span>{p.activeDays(active)}</span>
            <span>{p.longestStreak(longestStreak)}</span>
          </p>
        </div>
        <select
          value={year ?? "current"}
          onChange={(e) => pick(e.target.value)}
          aria-label={p.pastYear}
          className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 outline-none focus:border-rose-500"
        >
          <option value="current">{p.pastYear}</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div ref={scroller} className={`mt-5 overflow-x-auto pb-1 transition-opacity ${loading ? "opacity-40" : ""}`}>
        <div className="flex w-max gap-1.5">
          {months.map((m) => (
            <div key={m.key} className="flex flex-col items-center gap-1.5">
              <div className="flex gap-[2px]">
                {m.weeks.map((w, i) => (
                  <div key={i} className="flex flex-col gap-[2px]">
                    {w.map((c, j) =>
                      c ? (
                        <span key={j} title={p.dayTip(c.n, fmt(c.day))} className={`h-[9px] w-[9px] rounded-[2px] ${FILL[level(c.n)]}`} />
                      ) : (
                        <span key={j} className="h-[9px] w-[9px]" />
                      ),
                    )}
                  </div>
                ))}
              </div>
              <span className="text-[11px] text-zinc-500">{monthName(m.date)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-zinc-500">
        {p.less}
        {FILL.map((f) => <span key={f} className={`h-[10px] w-[10px] rounded-[3px] ${f}`} />)}
        {p.more}
      </div>
    </div>
  );
}
