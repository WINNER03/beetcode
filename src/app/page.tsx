import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import TopicMap, { type TopicProgress } from "@/components/TopicMap";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { user, rows, lastProblem } = await loadProblems();
  const { locale, t } = await getI18n();

  // Solved / total per tag, for the topic map
  const topics: Record<string, TopicProgress> = {};
  for (const r of rows) {
    for (const t of r.tags) {
      const entry = (topics[t] ??= { total: 0, solved: 0 });
      entry.total++;
      if (r.status === "solved") entry.solved++;
    }
  }
  const count = (d: string) => rows.filter((r) => r.difficulty === d).length;

  return (
    <main className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-12 py-14 lg:min-h-[calc(100vh-3.5rem)] lg:grid-cols-2 lg:py-10">
        <div>
          <p className="inline-block rounded-full border border-zinc-800 px-4 py-1.5 font-mono text-sm text-zinc-400">
            {t.home.stats(rows.length, count("easy"), count("medium"), count("hard"))}
          </p>
          <h1 className="mt-8 font-bold tracking-tight">
            <span className="block text-5xl sm:text-6xl">{t.home.heroTop}</span>
            <span className="block text-7xl leading-none sm:text-8xl lg:text-9xl">
              {t.home.heroBottom}<span className="text-rose-500">.</span>
            </span>
          </h1>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-zinc-400">
            {t.home.intro}{" "}
            {user ? t.home.introSignedIn : t.home.introSignedOut}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {lastProblem ? (
              <>
                <Link href={`/problems/${lastProblem.slug}`} className="rounded-md bg-rose-600 px-5 py-2.5 font-medium hover:bg-rose-500">
                  {t.continueTo(lastProblem.title)}
                </Link>
                <Link href="/problems" className="rounded-md border border-zinc-800 px-5 py-2.5 font-medium text-zinc-300 hover:bg-zinc-900">
                  {t.home.allProblems}
                </Link>
              </>
            ) : (
              <Link href="/problems" className="rounded-md bg-rose-600 px-5 py-2.5 font-medium hover:bg-rose-500">
                {t.home.start}
              </Link>
            )}
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <TopicMap progress={topics} locale={locale} />
        </div>
      </section>
    </main>
  );
}
