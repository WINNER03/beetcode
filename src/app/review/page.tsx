import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import { StatusDot } from "@/components/RoadmapGraph";
import { getI18n } from "@/lib/i18n/server";
import { DATE_LOCALE } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.study.review} · Beetcode` };
}

// Spaced repetition: the gap before the next review grows each time the problem is solved on a new day
const INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];
const DAY = 86_400_000;
const DIFF_TEXT = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" } as const;

export default async function ReviewPage() {
  const { supabase, user, rows } = await loadProblems();
  const { locale, t } = await getI18n();
  const r = t.study.reviewPage;

  const header = (
    <header className="max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{r.eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold">{r.title}</h1>
      <p className="mt-3 text-zinc-400">{r.intro}</p>
    </header>
  );

  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-10">
        {header}
        <Link href="/login?next=/review" className="mt-8 inline-block rounded-lg bg-rose-600 px-4 py-2.5 font-medium hover:bg-rose-500">{r.signIn}</Link>
      </main>
    );
  }

  const { data: accepted } = await supabase
    .from("submissions").select("problem_id, created_at").eq("status", "accepted").order("created_at");

  // Per problem: how many different days it was solved on, and when it was last solved
  const history = new Map<number, { days: Set<string>; last: number }>();
  for (const s of accepted ?? []) {
    const at = new Date(s.created_at as string);
    const h = history.get(s.problem_id) ?? { days: new Set<string>(), last: 0 };
    h.days.add(at.toISOString().slice(0, 10));
    h.last = Math.max(h.last, at.getTime());
    history.set(s.problem_id, h);
  }

  const now = Date.now();
  const items = rows.flatMap((p) => {
    const h = history.get(p.id);
    if (!h) return [];
    const gap = INTERVAL_DAYS[Math.min(h.days.size, INTERVAL_DAYS.length) - 1];
    const dueAt = h.last + gap * DAY;
    return [{ ...p, solvedDays: h.days.size, last: h.last, dueAt }];
  }).sort((a, b) => a.dueAt - b.dueAt);

  const due = items.filter((i) => i.dueAt <= now);
  const upcoming = items.filter((i) => i.dueAt > now);
  const fmt = new Intl.DateTimeFormat(DATE_LOCALE[locale], { month: "short", day: "numeric" });

  const list = (rowsToShow: typeof items, isDue: boolean) => (
    <ul className="mt-3 divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
      {rowsToShow.map((i) => (
        <li key={i.slug}>
          <Link href={`/problems/${i.slug}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-zinc-800/50">
            <StatusDot status={i.status} />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{i.title}</span>
              <span className="block text-xs text-zinc-500">
                {r.last}: {fmt.format(i.last)} · {r.solvedTimes(i.solvedDays)}
              </span>
            </span>
            <span className={`text-sm ${isDue ? "font-medium text-rose-400" : "text-zinc-400"}`}>
              {isDue ? r.overdue(Math.floor((now - i.dueAt) / DAY)) : r.inDays(Math.ceil((i.dueAt - now) / DAY))}
            </span>
            <span className={`w-16 text-right text-sm font-semibold ${DIFF_TEXT[i.difficulty]}`}>{t.difficulty[i.difficulty]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      {header}
      {!items.length ? (
        <p className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-8 text-center text-zinc-500">{r.empty}</p>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              {r.due}
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold">{due.length}</span>
            </h2>
            {due.length ? list(due, true) : (
              <p className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-6 py-5 text-emerald-300">{r.allCaught}</p>
            )}
          </section>
          {upcoming.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">{r.upcoming}</h2>
              {list(upcoming, false)}
            </section>
          )}
        </>
      )}
    </main>
  );
}
