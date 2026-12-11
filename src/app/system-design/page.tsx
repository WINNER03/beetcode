import Link from "next/link";
import { DESIGN_LESSONS, type DesignLesson } from "@/lib/system-design";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.systemDesign} · Beetcode` };
}

export default async function SystemDesign() {
  const { t } = await getI18n();
  const sd = t.systemDesign;
  const groups: [string, DesignLesson[]][] = [
    [sd.fundamentals, DESIGN_LESSONS.filter((l) => l.kind === "fundamentals")],
    [sd.caseStudies, DESIGN_LESSONS.filter((l) => l.kind === "case-study")],
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{sd.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{sd.title}</h1>
        <p className="mt-3 text-zinc-400">{sd.intro}</p>
      </header>

      {groups.map(([title, lessons]) => (
        <section key={title} className="mt-10">
          <h2 className="text-xl font-semibold">{title}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lessons.map((l) => (
              <Link
                key={l.slug}
                href={`/system-design/${l.slug}`}
                className="beet-lift group rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-rose-500/50 hover:bg-zinc-900/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold group-hover:text-rose-300">{l.title}</h3>
                  {l.important && (
                    <span className="shrink-0 rounded bg-rose-600/20 px-1.5 py-0.5 text-[11px] font-medium text-rose-300">
                      {sd.mustKnow}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{l.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
