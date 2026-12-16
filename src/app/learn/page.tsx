import NewsletterCard from "@/components/NewsletterCard";
import Link from "next/link";
import { CATEGORIES, LESSONS } from "@/lib/learn";
import { LESSON_VIDEOS } from "@/lib/learn/videos";
import { getI18n } from "@/lib/i18n/server";
import { COURSES, courseView } from "@/lib/study/courses";
import { CourseCards } from "@/components/CourseProgress";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.learn} · Beetcode` };
}

const ORDER = ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)", "O(n!)"];

export default async function Learn() {
  const { locale, t } = await getI18n();
  const mustKnow = LESSONS.filter((l) => l.important);

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{t.learn.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{t.learn.title}</h1>
        <p className="mt-3 text-zinc-400">
          {t.learn.intro(LESSONS.length)}
        </p>
        {t.learn.contentNote && <p className="mt-2 text-sm text-zinc-500">{t.learn.contentNote}</p>}
      </header>

      <NewsletterCard t={t} className="mt-6" />

      <section id="courses" className="mt-8 scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-xl font-semibold">{t.study.courses.title}</h2>
          <Link href="/cheatsheets" className="text-sm text-rose-400 hover:text-rose-300">{t.study.cheatSheets} →</Link>
        </div>
        <p className="mt-1 text-sm text-zinc-400">{t.study.courses.intro}</p>
        <CourseCards courses={COURSES.map((c) => courseView(c, locale))} />
      </section>

      <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
          <span className="mr-1 font-sans text-zinc-400">{t.learn.order}</span>
          {ORDER.map((o, i) => (
            <span key={o} className="flex items-center gap-2">
              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-zinc-100">{o}</span>
              {i < ORDER.length - 1 && <span className="text-zinc-600">→</span>}
            </span>
          ))}
          <Link href="/learn/big-o" className="ml-auto font-sans text-rose-400 hover:text-rose-300">
            {t.learn.cheatSheet}
          </Link>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-zinc-400">{t.learn.mustKnowTopics}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {mustKnow.map((l) => (
            <Link
              key={l.slug}
              href={`/learn/${l.slug}`}
              className="rounded-full border border-rose-500/40 bg-rose-950/60 px-3 py-1 text-sm text-rose-200 hover:bg-rose-900"
            >
              {l.title}
            </Link>
          ))}
        </div>
      </section>

      {CATEGORIES.map((cat) => (
        <section key={cat.id} id={cat.id} className="mt-10 scroll-mt-20">
          <h2 className="text-xl font-semibold">{cat.title}</h2>
          <p className="mt-1 text-sm text-zinc-400">{cat.blurb}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cat.lessons.map((l) => (
              <Link
                key={l.slug}
                href={`/learn/${l.slug}`}
                className="beet-lift group rounded-xl border border-zinc-800 bg-zinc-900 p-4 transition-colors hover:border-rose-500/50 hover:bg-zinc-900/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold group-hover:text-rose-300">{l.title}</h3>
                  <div className="flex shrink-0 gap-1.5">
                    {LESSON_VIDEOS[l.slug] && (
                      <span className="flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-300">
                        <span aria-hidden>▶</span> {t.learn.videoBadge}
                      </span>
                    )}
                    {l.important && (
                      <span className="rounded bg-rose-600/20 px-1.5 py-0.5 text-[11px] font-medium text-rose-300">
                        {t.learn.mustKnow}
                      </span>
                    )}
                  </div>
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
