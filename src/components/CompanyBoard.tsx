"use client";

// A company's page: the questions candidates report for it in a period (30 days, 3 months, 6 months,
// all time), most reported first, with the learner's progress on that period's list.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { ProblemRow } from "@/components/PracticeBoard";
import { companySlug } from "@/lib/study/companies";

export type PeriodList = { id: string; slugs: string[] };

const DIFF = {
  easy: { text: "text-emerald-400", rank: 0 },
  medium: { text: "text-amber-400", rank: 1 },
  hard: { text: "text-red-400", rank: 2 },
} as const;
const BARS = 8;

type Sort = "frequency" | "difficulty" | "acceptance" | "number";

export default function CompanyBoard({ name, problems, lists, initialPeriod, updated, signedIn }: {
  name: string; problems: ProblemRow[]; lists: PeriodList[]; initialPeriod: string;
  updated: string | null; signedIn: boolean;
}) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const c = t.study.companyPage;
  const [period, setPeriod] = useState(initialPeriod);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("frequency");

  const bySlug = useMemo(() => new Map(problems.map((p) => [p.slug, p])), [problems]);
  const list = lists.find((l) => l.id === period) ?? lists[0];

  // Questions of this period that Beetcode has, with how often they are reported (from list position)
  const rows = useMemo(() => {
    const total = list.slugs.length;
    return list.slugs.flatMap((slug, i) => {
      const p = bySlug.get(slug);
      return p ? [{ ...p, bars: Math.max(1, Math.ceil(BARS * (1 - i / total))), rank: i }] : [];
    });
  }, [list, bySlug]);
  const missing = list.slugs.length - rows.length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = rows.filter((p) => !term || p.title.toLowerCase().includes(term) || String(p.order_index) === term);
    const by: Record<Sort, (a: typeof out[number], b: typeof out[number]) => number> = {
      frequency: (a, b) => a.rank - b.rank,
      difficulty: (a, b) => DIFF[a.difficulty].rank - DIFF[b.difficulty].rank || a.rank - b.rank,
      acceptance: (a, b) => (b.acceptance ?? -1) - (a.acceptance ?? -1) || a.rank - b.rank,
      number: (a, b) => a.order_index - b.order_index,
    };
    return [...out].sort(by[sort]);
  }, [rows, q, sort]);

  const solved = rows.filter((p) => p.status === "solved").length;
  const attempting = rows.filter((p) => p.status === "attempted").length;
  const next = rows.find((p) => p.status !== "solved") ?? rows[0];

  const choosePeriod = (id: string) => {
    setPeriod(id);
    router.replace(`?period=${id}`, { scroll: false });
  };
  const pickRandom = () => {
    const pool = shown.filter((p) => p.status !== "solved");
    const from = pool.length ? pool : shown;
    if (from.length) router.push(`/problems/${from[Math.floor(Math.random() * from.length)].slug}`);
  };

  const date = updated
    ? new Date(`${updated}T00:00:00`).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })
    : null;
  // Gauge: three quarters of a circle, r = 52
  const arc = 2 * Math.PI * 52 * 0.75;
  const pct = rows.length ? solved / rows.length : 0;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* ---------- Company card ---------- */}
      <aside className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 lg:sticky lg:top-6 lg:w-[380px]">
        <Link href="/problems" className="text-sm text-zinc-500 hover:text-zinc-300">{c.back}</Link>
        <div className="mt-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 text-4xl font-bold text-white shadow-lg shadow-rose-900/30">
          {name[0]}
        </div>
        <h1 className="mt-5 text-4xl font-bold tracking-tight">{name}<span className="text-rose-500">.</span></h1>
        <p className="mt-2 text-zinc-400">
          {c.questions(rows.length)} · {c.periods[list.id]}
        </p>

        <div className="mt-5 flex items-center gap-3">
          {next && (
            <Link href={`/problems/${next.slug}`} className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-6 py-3 font-semibold text-white hover:bg-rose-500">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 4v16l13-8z" /></svg>
              {c.practice}
            </Link>
          )}
          <button
            onClick={pickRandom} title={c.random} aria-label={c.random}
            className="rounded-full border border-zinc-700 p-3 text-zinc-400 hover:border-rose-500 hover:text-rose-300"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
          </button>
        </div>
        {date && (
          <p className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>
            {c.updated(date)}
          </p>
        )}

        <div className="mt-6 border-t border-zinc-800 pt-5">
          <p className="font-semibold">{c.progress} <span className="font-normal text-zinc-500">· {c.periods[list.id]}</span></p>
          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full rotate-[135deg]">
                <circle cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-zinc-800" strokeDasharray={`${arc} 1000`} />
                {solved > 0 && (
                  <circle cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-rose-500" strokeDasharray={`${arc * pct} 1000`} />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold leading-none">{signedIn ? solved : "–"}<span className="text-base font-normal text-zinc-500">/{rows.length}</span></span>
                <span className="mt-1 text-sm text-zinc-400">✓ {c.solved}</span>
                {signedIn && <span className="mt-1 text-xs text-zinc-500">{c.attempting(attempting)}</span>}
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {(["easy", "medium", "hard"] as const).map((d) => {
                const all = rows.filter((p) => p.difficulty === d);
                return (
                  <div key={d} className="rounded-xl bg-zinc-950/50 px-3 py-2 text-center">
                    <p className={`text-xs font-semibold ${DIFF[d].text}`}>{t.difficulty[d]}</p>
                    <p className="font-mono text-sm text-zinc-300">{signedIn ? all.filter((p) => p.status === "solved").length : "–"}/{all.length}</p>
                  </div>
                );
              })}
            </div>
          </div>
          {!signedIn && (
            <Link href={`/login?next=${encodeURIComponent(`/companies/${companySlug(name)}`)}`} className="mt-4 block text-center text-sm text-rose-400 hover:text-rose-300">
              {t.study.signInToTrack}
            </Link>
          )}
        </div>
        <p className="mt-5 text-xs text-zinc-600">{c.note}</p>
      </aside>

      {/* ---------- Questions ---------- */}
      <section className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search}
              className="w-full rounded-full border border-zinc-800 bg-zinc-900 py-2.5 pl-11 pr-4 outline-none placeholder:text-zinc-500 focus:border-rose-500"
            />
          </div>
          <label className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm text-zinc-400" title={c.sort}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" /></svg>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={c.sort} className="bg-transparent text-zinc-200 outline-none">
              {(Object.keys(c.sortBy) as Sort[]).map((s) => <option key={s} value={s} className="bg-zinc-900">{c.sortBy[s]}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white" title={c.period}>
            <select value={list.id} onChange={(e) => choosePeriod(e.target.value)} aria-label={c.period} className="cursor-pointer bg-transparent outline-none">
              {lists.map((l) => <option key={l.id} value={l.id} className="bg-zinc-900 text-zinc-100">{c.periods[l.id]}</option>)}
            </select>
          </label>
        </div>

        {missing > 0 && (
          <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-zinc-400">
            <span className="text-rose-400">↗</span> {c.notYet(missing)}
          </p>
        )}

        <ul className="mt-4 flex flex-col gap-2">
          {shown.map((p) => (
            <li key={p.id}>
              <Link
                href={`/problems/${p.slug}`}
                className="flex items-center gap-4 rounded-xl border border-transparent bg-zinc-900 px-5 py-4 transition-colors hover:border-zinc-700 hover:bg-zinc-800/60"
              >
                <span className="flex w-5 shrink-0 justify-center">
                  {p.status === "solved" ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400" aria-label={t.board.solved}><path d="m5 12 5 5 9-10" /></svg>
                  ) : p.status === "attempted" ? (
                    <span className="h-3 w-3 rounded-full border-2 border-amber-500" title={t.board.attempted} />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">
                  <span className="text-zinc-500">{p.order_index}. </span>{p.title}
                </span>
                <span className="hidden w-16 text-right text-sm text-zinc-400 sm:inline" title={t.board.acceptanceRate}>
                  {p.acceptance == null ? "–" : `${p.acceptance.toFixed(1)}%`}
                </span>
                <span className={`w-20 text-right text-sm font-semibold ${DIFF[p.difficulty].text}`}>{t.difficulty[p.difficulty]}</span>
                <span className="hidden w-16 justify-end sm:flex" title={c.frequency}>
                  <svg width="48" height="14" viewBox="0 0 48 14" aria-hidden>
                    {Array.from({ length: BARS }, (_, i) => (
                      <line key={i} x1={3 + i * 6} x2={3 + i * 6} y1="2" y2="12" strokeWidth="3" strokeLinecap="round"
                        className={i < p.bars ? "stroke-rose-500" : "stroke-zinc-700"} />
                    ))}
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {!shown.length && (
          <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 px-6 py-8 text-center text-zinc-500">{c.noMatch}</p>
        )}
      </section>
    </div>
  );
}
