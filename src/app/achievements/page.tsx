import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { getDaily } from "@/lib/daily";
import { bestTopic, computeBadges } from "@/lib/badges";
import DailyCard from "@/components/daily/DailyCard";
import DailyCalendar from "@/components/daily/DailyCalendar";
import BadgeGrid from "@/components/daily/BadgeGrid";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.achievements.title} · Beetcode` };
}

export default async function AchievementsPage() {
  const supabase = await createClient();
  const { t } = await getI18n();
  const { data: { user } } = await supabase.auth.getUser();
  const daily = await getDaily(supabase);

  const header = (
    <div className="beet-rise">
      <p className="text-sm font-semibold uppercase tracking-wider text-rose-400">{t.achievements.eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t.achievements.title}</h1>
      <p className="mt-3 max-w-2xl text-zinc-400">{t.achievements.intro}</p>
    </div>
  );

  if (!user) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-12">
        {header}
        {daily && <div className="mt-8 max-w-xl"><DailyCard daily={daily} signedIn={false} /></div>}
        <Link href="/login?next=/achievements" className="mt-8 inline-block rounded-md bg-rose-600 px-5 py-2.5 font-medium text-white hover:bg-rose-500">
          {t.achievements.signIn}
        </Link>
      </main>
    );
  }

  const [{ data: problems }, { data: solvedRows }, { data: accepted }] = await Promise.all([
    supabase.from("problems").select("id, difficulty, tags"),
    supabase.from("user_progress").select("problem_id").eq("status", "solved"),
    supabase.from("submissions").select("language").eq("status", "accepted").limit(5000),
  ]);
  const all = (problems ?? []) as { id: number; difficulty: string; tags: string[] }[];
  const solvedIds = new Set((solvedRows ?? []).map((r) => r.problem_id as number));
  const hard = all.filter((p) => p.difficulty === "hard");
  const topic = bestTopic(all, solvedIds);
  const me = daily?.me ?? { streak: 0, best_streak: 0, total: 0, days: [], solved_today: false };

  const badges = computeBadges({
    solved: solvedIds.size,
    totalProblems: all.length,
    solvedHard: hard.filter((p) => solvedIds.has(p.id)).length,
    totalHard: hard.length,
    languages: new Set((accepted ?? []).map((s) => s.language)).size,
    bestTopic: topic.have,
    bestTopicTotal: topic.need,
    bestStreak: me.best_streak,
    dailyTotal: me.total,
  });
  const earned = badges.filter((b) => b.earned).length;

  const stats = [
    { label: t.achievements.current, value: me.streak, icon: "🔥", lit: me.solved_today },
    { label: t.achievements.best, value: me.best_streak, icon: "🏅", lit: true },
    { label: t.achievements.total, value: me.total, icon: "📅", lit: true },
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      {header}

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {daily && <div className="beet-rise-2"><DailyCard daily={daily} signedIn /></div>}
          <div className="beet-rise-3 grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
                <p className="text-xs text-zinc-500">{s.label}</p>
                <p className="mt-2 flex items-baseline gap-2 text-3xl font-bold tabular-nums">
                  <span className={`text-2xl ${s.lit ? "" : "opacity-40 grayscale"}`} aria-hidden="true">{s.icon}</span>
                  {s.value}
                </p>
                <p className="mt-1 text-xs text-zinc-500">{t.achievements.days(s.value)}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="beet-rise-3">
          <h2 className="mb-3 text-sm font-semibold text-zinc-300">{t.achievements.calendar}</h2>
          <DailyCalendar days={me.days} today={daily?.day ?? new Date().toISOString().slice(0, 10)} />
        </div>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">{t.achievements.badges}</h2>
          <p className="text-sm text-zinc-500">{t.achievements.earned(earned, badges.length)}</p>
        </div>
        <div className="mt-4"><BadgeGrid badges={badges} /></div>
      </section>
    </main>
  );
}
