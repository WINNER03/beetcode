import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import { ROADMAP } from "@/lib/study/roadmap";
import { findLesson } from "@/lib/learn";
import RoadmapGraph, { type RoadmapNodeView } from "@/components/RoadmapGraph";
import InterviewFlowMap from "@/components/InterviewFlowMap";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.roadmap} · Beetcode` };
}

export default async function RoadmapPage() {
  const { user, rows } = await loadProblems();
  const { locale, t } = await getI18n();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  const nodes: RoadmapNodeView[] = ROADMAP.map((n) => ({
    id: n.id,
    title: n.title[locale],
    x: n.x,
    y: n.y,
    after: n.after,
    lessons: n.lessons.map((slug) => ({ slug, title: findLesson(slug)?.lesson.title ?? slug })),
    problems: n.problems.flatMap((slug) => {
      const r = bySlug.get(slug);
      return r ? [{ slug, title: r.title, difficulty: r.difficulty, status: r.status }] : [];
    }),
  }));
  const solved = rows.filter((r) => r.status === "solved").length;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{t.study.roadmapPage.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold">{t.study.roadmapPage.title}</h1>
          <p className="mt-3 text-zinc-400">{t.study.roadmapPage.intro}</p>
        </div>
        <div className="text-right">
          {user ? (
            <p className="font-mono text-sm text-zinc-400">{t.study.solvedOf(solved, rows.length)}</p>
          ) : (
            <Link href="/login?next=/roadmap" className="text-sm text-rose-400 hover:text-rose-300">{t.study.signInToTrack}</Link>
          )}
        </div>
      </header>
      <div className="mt-8">
        <RoadmapGraph nodes={nodes} signedIn={!!user} />
      </div>
      <section id="interview-flow" className="mt-14 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-5 py-8">
        <h2 className="text-center text-2xl font-bold">{t.interviewFlow.title}</h2>
        <p className="mb-6 mt-2 text-center text-zinc-400">{t.interviewFlow.intro}</p>
        <InterviewFlowMap text={t.interviewFlow} />
      </section>
    </main>
  );
}
