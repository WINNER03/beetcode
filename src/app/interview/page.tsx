import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import { getI18n } from "@/lib/i18n/server";
import InterviewFlowMap from "@/components/InterviewFlowMap";
import RandomInterviewButton from "@/components/RandomInterviewButton";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.interview.page.title} · Beetcode` };
}

const LEVELS = ["easy", "medium", "hard"] as const;
const LEVEL_COLOR = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };

export default async function InterviewHome() {
  const { user, rows } = await loadProblems();
  const { t } = await getI18n();
  const p = t.interview.page;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{p.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{p.title}</h1>
        <p className="mt-3 leading-relaxed text-zinc-400">{p.intro}</p>
        {!user && (
          <Link href="/login?next=/interview" className="mt-5 inline-block rounded-md bg-rose-600 px-5 py-2.5 font-medium text-white hover:bg-rose-500">
            {p.signIn}
          </Link>
        )}
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {p.features.map((f) => (
          <div key={f.title} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
            <p className="font-mono text-2xl text-rose-400">{f.icon}</p>
            <h2 className="mt-3 font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">{f.body}</p>
          </div>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">{p.pickTitle}</h2>
        <p className="mt-1 text-zinc-400">{p.pickIntro}</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {LEVELS.map((level) => {
            const slugs = rows.filter((r) => r.difficulty === level).map((r) => r.slug);
            return (
              <div key={level} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                <h3 className={`text-lg font-semibold ${LEVEL_COLOR[level]}`}>{t.difficulty[level]}</h3>
                <p className="mt-1 text-sm text-zinc-400">{t.board.blurb[level]}</p>
                <p className="mt-1 font-mono text-xs text-zinc-500">{p.count(slugs.length)}</p>
                <RandomInterviewButton slugs={slugs} label={p.random} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">{p.allTitle}</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {LEVELS.map((level) => (
            <ul key={level} className="space-y-1 text-sm">
              <li className={`mb-2 font-semibold ${LEVEL_COLOR[level]}`}>{t.difficulty[level]}</li>
              {rows.filter((r) => r.difficulty === level).map((r) => (
                <li key={r.slug}>
                  <Link href={`/problems/${r.slug}?tab=interview`} className="flex gap-2 text-zinc-300 hover:text-rose-300">
                    <span className="w-4 shrink-0 text-emerald-400">{r.status === "solved" ? "✓" : ""}</span>
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <section className="mt-14 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-center text-xl font-bold">{t.interviewFlow.title}</h2>
        <p className="mb-6 mt-1 text-center text-sm text-zinc-500">{t.interviewFlow.intro}</p>
        <InterviewFlowMap text={t.interviewFlow} />
      </section>
    </main>
  );
}
