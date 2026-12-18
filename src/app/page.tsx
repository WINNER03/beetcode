import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import TopicMap, { type TopicProgress } from "@/components/TopicMap";
import { getI18n } from "@/lib/i18n/server";
import Greeting from "@/components/Greeting";
import Slogan from "@/components/Slogan";
import DailyCard from "@/components/daily/DailyCard";
import { getDaily } from "@/lib/daily";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { user, rows, lastProblem } = await loadProblems();
  const { locale, t } = await getI18n();
  const daily = await getDaily(await createClient());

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
  // First name for the greeting: profile name, then GitHub handle, then the email's local part
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = [meta.full_name, meta.name, meta.user_name].find((v) => typeof v === "string" && v.trim()) as string | undefined;
  const firstName = (fullName ?? user?.email?.split("@")[0] ?? "").trim().split(/\s+/)[0];

  return (
    <main className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-12 py-14 lg:min-h-[calc(100vh-3.5rem)] lg:grid-cols-2 lg:py-10">
        <div>
          {user && <div className="mb-8"><Greeting name={firstName} /></div>}
          <p className="beet-rise inline-block rounded-full border border-zinc-800 px-4 py-1.5 font-mono text-sm text-zinc-400">
            {t.home.stats(rows.length, count("easy"), count("medium"), count("hard"))}
          </p>
          <h1 className="beet-rise-2 mt-8 font-bold tracking-tight">
            <span className="block text-3xl sm:text-4xl">{t.home.heroTop}</span>
            <span className="block text-6xl leading-none sm:text-8xl xl:text-9xl">
              {t.home.heroBottom}<span className="text-rose-500">.</span>
            </span>
          </h1>
          <Slogan className="beet-rise-3 mt-6 text-2xl sm:text-3xl" />
          <p className="beet-rise-3 mt-6 max-w-md text-lg leading-relaxed text-zinc-400">
            {t.home.intro}{" "}
            {user ? t.home.introSignedIn : t.home.introSignedOut}
          </p>
          <div className="beet-rise-4 mt-8 flex flex-wrap gap-3">
            {lastProblem ? (
              <>
                <Link href={`/problems/${lastProblem.slug}`} className="rounded-md bg-rose-600 px-5 py-2.5 font-medium text-white shadow-lg shadow-rose-600/25 transition-all hover:-translate-y-0.5 hover:bg-rose-500">
                  {t.continueTo(lastProblem.title)}
                </Link>
                <Link href="/problems" className="rounded-md border border-zinc-800 px-5 py-2.5 font-medium text-zinc-300 hover:bg-zinc-900">
                  {t.home.allProblems}
                </Link>
              </>
            ) : (
              <Link href="/problems" className="rounded-md bg-rose-600 px-5 py-2.5 font-medium text-white shadow-lg shadow-rose-600/25 transition-all hover:-translate-y-0.5 hover:bg-rose-500">
                {t.home.start}
              </Link>
            )}
            <Link href="/interview" className="rounded-md border border-rose-500/40 px-5 py-2.5 font-medium text-rose-300 hover:bg-rose-500/10">
              🎙 {t.interview.page.title}
            </Link>
          </div>
          {daily && <div className="beet-rise-4 mt-10 max-w-xl"><DailyCard daily={daily} signedIn={!!user} /></div>}
        </div>
        <div className="beet-rise-3 flex justify-center lg:justify-end">
          <TopicMap progress={topics} locale={locale} />
        </div>
      </section>
    </main>
  );
}
