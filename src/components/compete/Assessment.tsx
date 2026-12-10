"use client";

// Timed online assessments: pick a format, solve the problems before time runs out, see the results.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserId } from "@/components/community/parts";
import {
  ASSESSMENT_KINDS, POINTS, assessmentEnd, clock,
  type Assessment, type AssessmentKind, type Difficulty,
} from "@/lib/compete";
import { useI18n } from "@/lib/i18n/client";

const DIFF_TEXT: Record<Difficulty, string> = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };
const COLUMNS = "id, kind, problem_ids, duration_min, started_at, finished_at";

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

// ------------------------------------------------------------------ start page
export function AssessmentHome() {
  const { locale, t } = useI18n();
  const a = t.compete.assessment;
  const router = useRouter();
  const userId = useUserId();
  const [past, setPast] = useState<Assessment[] | null>(null);
  const [busy, setBusy] = useState<AssessmentKind | null>(null);
  const [error, setError] = useState("");
  const now = useNow(5000);

  useEffect(() => {
    if (!userId) return;
    createClient().from("assessments").select(COLUMNS).order("started_at", { ascending: false }).limit(20)
      .then(({ data }) => setPast((data ?? []) as Assessment[]));
  }, [userId]);

  const start = async (kind: AssessmentKind) => {
    setBusy(kind);
    setError("");
    const supabase = createClient();
    const [{ data: problems }, { data: solved }] = await Promise.all([
      supabase.from("problems").select("id, difficulty"),
      supabase.from("user_progress").select("problem_id").eq("status", "solved"),
    ]);
    const done = new Set((solved ?? []).map((r) => r.problem_id as number));
    const picked: number[] = [];
    for (const diff of ASSESSMENT_KINDS[kind].problems) {
      const pool = (problems ?? []).filter((p) => p.difficulty === diff && !picked.includes(p.id));
      const fresh = pool.filter((p) => !done.has(p.id));
      const from = fresh.length ? fresh : pool;
      if (!from.length) { setBusy(null); setError(a.noProblems); return; }
      picked.push(from[Math.floor(Math.random() * from.length)].id);
    }
    const { data, error } = await supabase.from("assessments")
      .insert({ kind, problem_ids: picked, duration_min: ASSESSMENT_KINDS[kind].minutes }).select("id").single();
    if (error || !data) { setBusy(null); setError(t.compete.error); return; }
    router.push(`/compete/assessment/${data.id}`);
  };

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(ASSESSMENT_KINDS) as AssessmentKind[]).map((kind) => {
          const f = ASSESSMENT_KINDS[kind];
          return (
            <div key={kind} className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="font-semibold">{a.formats[kind]}</h2>
              <p className="mt-1 text-sm text-zinc-400">{a.problems(f.problems.length)} · {t.compete.minutes(f.minutes)}</p>
              <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
                {f.problems.map((d, i) => (
                  <span key={i} className={`rounded-full bg-zinc-800 px-2 py-0.5 ${DIFF_TEXT[d]}`}>{t.difficulty[d]}</span>
                ))}
              </p>
              <div className="mt-5 flex-1" />
              {userId === null ? (
                <Link href="/login?next=/compete/assessment" className="rounded-lg bg-rose-600 px-4 py-2 text-center text-sm font-medium hover:bg-rose-500">{t.compete.signIn}</Link>
              ) : (
                <button
                  onClick={() => start(kind)} disabled={!userId || !!busy}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500 disabled:opacity-50"
                >
                  {busy === kind ? a.starting : a.start}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      <p className="mt-4 text-sm text-zinc-500">{a.howItWorks}</p>

      {userId && (
        <section className="mt-10">
          <h2 className="font-semibold">{a.past}</h2>
          {past && past.length === 0 && <p className="mt-3 text-sm text-zinc-500">{a.none}</p>}
          {past && past.length > 0 && (
            <ul className="mt-3 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {past.map((p) => {
                const live = !p.finished_at && assessmentEnd(p) > now;
                return (
                  <li key={p.id}>
                    <Link href={`/compete/assessment/${p.id}`} className="flex items-center gap-4 px-4 py-3 text-sm hover:bg-zinc-800/50">
                      <span className="flex-1 font-medium">{a.formats[p.kind] ?? p.kind}</span>
                      <span className="text-zinc-500">{new Date(p.started_at).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                      <span className={live ? "text-amber-300" : "text-rose-400"}>{live ? a.resume : a.view}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ the assessment itself
type Problem = { id: number; slug: string; title: string; difficulty: Difficulty };
type Sub = { problem_id: number; status: string; passed: number; total: number; created_at: string };

export function AssessmentRoom({ id }: { id: number }) {
  const { t } = useI18n();
  const a = t.compete.assessment;
  const [data, setData] = useState<{ test: Assessment; problems: Problem[] } | null | undefined>(undefined);
  const [subs, setSubs] = useState<Sub[]>([]);
  const now = useNow();

  useEffect(() => {
    const supabase = createClient();
    supabase.from("assessments").select(COLUMNS).eq("id", id).maybeSingle().then(async ({ data: test }) => {
      if (!test) { setData(null); return; }
      const { data: problems } = await supabase.from("problems").select("id, slug, title, difficulty").in("id", test.problem_ids);
      const order = new Map((test.problem_ids as number[]).map((p, i) => [p, i]));
      setData({ test: test as Assessment, problems: ((problems ?? []) as Problem[]).sort((x, y) => order.get(x.id)! - order.get(y.id)!) });
    });
  }, [id]);

  const test = data?.test;
  const end = test ? assessmentEnd(test) : 0;
  const over = !!test && (now >= end || !!test.finished_at);

  const loadSubs = useCallback(async () => {
    if (!test) return;
    const { data } = await createClient().from("submissions")
      .select("problem_id, status, passed, total, created_at")
      .in("problem_id", test.problem_ids)
      .gte("created_at", test.started_at)
      .lte("created_at", new Date(assessmentEnd(test)).toISOString())
      .order("created_at");
    setSubs((data ?? []) as Sub[]);
  }, [test]);

  // Refresh when coming back from a problem tab, and every 15 s while running
  useEffect(() => {
    loadSubs();
    if (over) return;
    const iv = setInterval(loadSubs, 15000);
    window.addEventListener("focus", loadSubs);
    return () => { clearInterval(iv); window.removeEventListener("focus", loadSubs); };
  }, [loadSubs, over]);

  // Time ran out: close it so it no longer shows as in progress
  useEffect(() => {
    if (test && !test.finished_at && now >= end) {
      const at = new Date(end).toISOString();
      createClient().from("assessments").update({ finished_at: at }).eq("id", test.id).then(() => {
        setData((d) => (d ? { ...d, test: { ...d.test, finished_at: at } } : d));
      });
    }
  }, [test, now, end]);

  const finish = async () => {
    if (!test || !confirm(a.finishConfirm)) return;
    const at = new Date().toISOString();
    await createClient().from("assessments").update({ finished_at: at }).eq("id", test.id);
    setData((d) => (d ? { ...d, test: { ...d.test, finished_at: at } } : d));
  };

  if (data === undefined) return <p className="text-sm text-zinc-500">…</p>;
  if (data === null || !test) return <p className="text-sm text-zinc-500">{t.community.notFound}</p>;

  const stats = data.problems.map((p) => {
    const mine = subs.filter((s) => s.problem_id === p.id);
    const firstAc = mine.find((s) => s.status === "accepted");
    const best = mine.reduce((m, s) => Math.max(m, s.total ? s.passed / s.total : 0), 0);
    const bestSub = mine.reduce<Sub | null>((m, s) => (!m || s.passed / (s.total || 1) > m.passed / (m.total || 1) ? s : m), null);
    return { p, mine, firstAc, best, bestSub };
  });
  const maxPoints = data.problems.reduce((s, p) => s + POINTS[p.difficulty], 0);
  const score = stats.reduce((s, x) => s + POINTS[x.p.difficulty] * x.best, 0);
  const pct = maxPoints ? Math.round((100 * score) / maxPoints) : 0;
  const elapsed = (iso: string) => clock(new Date(iso).getTime() - new Date(test.started_at).getTime());

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{a.title}</p>
          <h1 className="mt-1 text-2xl font-bold">{a.formats[test.kind]}</h1>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-zinc-500">{over ? a.results : t.compete.timeLeft}</p>
          <p className={`font-mono text-3xl font-bold ${over ? "text-zinc-400" : end - now < 5 * 60_000 ? "text-red-400" : "text-zinc-100"}`}>
            {over ? `${pct}%` : clock(end - now)}
          </p>
        </div>
      </div>

      {!over && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-rose-500 transition-[width]" style={{ width: `${100 * Math.min(1, (now - new Date(test.started_at).getTime()) / (test.duration_min * 60_000))}%` }} />
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {stats.map(({ p, mine, firstAc, bestSub }, i) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4">
            <span className="font-mono text-sm text-zinc-500">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.title}</p>
              <p className="mt-0.5 text-xs">
                <span className={DIFF_TEXT[p.difficulty]}>{t.difficulty[p.difficulty]}</span>
                <span className="text-zinc-500"> · {POINTS[p.difficulty]} pts</span>
              </p>
            </div>
            <div className="text-right text-xs">
              {firstAc ? (
                <p className="font-medium text-emerald-400">✓ {a.solvedIn(elapsed(firstAc.created_at))}</p>
              ) : bestSub ? (
                <p className="text-amber-300">{a.tests(bestSub.passed, bestSub.total)}</p>
              ) : (
                <p className="text-zinc-500">{a.notAttempted}</p>
              )}
              {mine.length > 0 && <p className="mt-0.5 text-zinc-500">{a.attempts(mine.length)}</p>}
            </div>
            {!over && (
              <Link href={`/problems/${p.slug}?oa=${test.id}`} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">{a.solve}</Link>
            )}
          </li>
        ))}
      </ul>

      {over ? (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="font-semibold">{a.score}: {Math.round(score * 10) / 10} / {maxPoints} ({pct}%)</p>
          <p className="mt-1 text-sm text-zinc-400">{a.scoreNote}</p>
          <Link href="/compete/assessment" className="mt-4 inline-block rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">{a.again}</Link>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-sm text-zinc-500">{a.howItWorks}</p>
          <button onClick={finish} className="shrink-0 rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800">{a.finish}</button>
        </div>
      )}
    </div>
  );
}
