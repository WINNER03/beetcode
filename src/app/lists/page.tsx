import Link from "next/link";
import { loadProblems } from "@/lib/problems";
import { STUDY_LISTS } from "@/lib/study/lists";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.study.studyLists} · Beetcode` };
}

export default async function ListsPage() {
  const { user, rows } = await loadProblems();
  const { locale, t } = await getI18n();
  const status = new Map(rows.map((r) => [r.slug, r.status]));

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{t.study.listsPage.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{t.study.listsPage.title}</h1>
        <p className="mt-3 text-zinc-400">{t.study.listsPage.intro}</p>
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {STUDY_LISTS.map((l) => {
          const solved = l.problems.filter((s) => status.get(s) === "solved").length;
          const pct = (100 * solved) / l.problems.length;
          return (
            <Link
              key={l.slug}
              href={`/lists/${l.slug}`}
              className="beet-lift group flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition-colors hover:border-rose-500/50"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold group-hover:text-rose-300">{l.title[locale]}</h2>
                <span className="text-sm text-zinc-500">{t.study.problemsCount(l.problems.length)}</span>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-400">{l.blurb[locale]}</p>
              {user && (
                <>
                  <p className="mt-4 font-mono text-xs text-zinc-500">{t.study.solvedOf(solved, l.problems.length)}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${pct}%` }} />
                  </div>
                </>
              )}
              <span className="mt-4 text-sm font-medium text-rose-400">{t.study.listsPage.open}</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-3 text-sm">
        <Link href="/roadmap" className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 hover:border-zinc-600">{t.study.roadmap} →</Link>
        <Link href="/review" className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 hover:border-zinc-600">{t.study.review} →</Link>
        <Link href="/cheatsheets" className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 hover:border-zinc-600">{t.study.cheatSheets} →</Link>
      </div>
    </main>
  );
}
