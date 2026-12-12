import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import PracticeBoard from "@/components/PracticeBoard";
import ActivityCalendar from "@/components/ActivityCalendar";
import DailyCard from "@/components/daily/DailyCard";
import { getDaily } from "@/lib/daily";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.problems} · Beetcode` };
}

const DIFFS = [
  { id: "easy", text: "text-emerald-400" },
  { id: "medium", text: "text-amber-400" },
  { id: "hard", text: "text-red-400" },
] as const;

export default async function Problems({ searchParams }: { searchParams: Promise<{ topic?: string; difficulty?: string; company?: string }> }) {
  const { topic = "", difficulty = "all", company = "" } = await searchParams;
  const { supabase, user, rows, lastProblem } = await loadProblems();
  const daily = await getDaily(supabase);
  const { t } = await getI18n();

  // Days with an accepted submission drive the calendar and the streaks
  const { data: accepted } = user
    ? await supabase.from("submissions").select("created_at").eq("status", "accepted").order("created_at")
    : { data: [] };

  const solved = rows.filter((r) => r.status === "solved").length;
  const pct = rows.length ? solved / rows.length : 0;
  // Gauge: three quarters of a circle, r = 52
  const arc = 2 * Math.PI * 52 * 0.75;

  if (!rows.length) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-10">
        <p className="rounded-lg border border-zinc-800 px-4 py-6 text-zinc-500">
          {t.progress.empty}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-[1800px] flex-col gap-6 px-4 py-6 xl:flex-row">
      <PracticeBoard
        key={`${topic}|${difficulty}|${company}`}
        problems={rows}
        signedIn={!!user}
        initialTopic={topic}
        initialCompany={company}
        initialDifficulty={DIFFS.some((d) => d.id === difficulty) ? difficulty : "all"}
      />

      <aside className="flex shrink-0 flex-col gap-6 xl:w-[340px]">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="font-semibold">{t.progress.title}</p>
          <div className="mt-4 flex items-center justify-between gap-4">
            <dl className="flex-1 space-y-3 font-mono text-sm">
              {DIFFS.map((d) => {
                const all = rows.filter((r) => r.difficulty === d.id);
                return (
                  <div key={d.id} className="flex justify-between">
                    <dt className={`font-semibold ${d.text}`}>{t.difficulty[d.id]}</dt>
                    <dd className="text-zinc-300">{all.filter((r) => r.status === "solved").length}/{all.length}</dd>
                  </div>
                );
              })}
            </dl>
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full rotate-[135deg]">
                <circle cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-zinc-800" strokeDasharray={`${arc} 1000`} />
                {solved > 0 && (
                  <circle cx="60" cy="60" r="52" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-rose-500" strokeDasharray={`${arc * pct} 1000`} />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold leading-none">{solved}</span>
                <span className="mt-1 font-mono text-xs text-zinc-400">/{rows.length}</span>
                <span className="text-xs text-zinc-400">{t.progress.solved}</span>
              </div>
            </div>
          </div>
          {lastProblem ? (
            <Link href={`/problems/${lastProblem.slug}`} className="mt-5 block truncate rounded-lg bg-rose-600 px-4 py-2.5 text-center font-medium hover:bg-rose-500">
              {t.continueTo(lastProblem.title)}
            </Link>
          ) : !user ? (
            <Link href="/login?next=/problems" className="mt-5 block rounded-lg bg-rose-600 px-4 py-2.5 text-center font-medium hover:bg-rose-500">
              {t.progress.signIn}
            </Link>
          ) : null}
        </div>

        {daily && <DailyCard daily={daily} signedIn={!!user} />}
        <ActivityCalendar solvedAt={(accepted ?? []).map((s) => s.created_at as string)} signedIn={!!user} />
      </aside>
    </main>
  );
}
