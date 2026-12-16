import NewsletterCard from "@/components/NewsletterCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import CodeTabs from "@/components/CodeTabs";
import BigOChart from "@/components/BigOChart";
import SortingTable from "@/components/SortingTable";
import LessonVideo from "@/components/LessonVideo";
import { LESSON_VIDEOS } from "@/lib/learn/videos";

import LessonCompleteButton from "@/components/LessonCompleteButton";
import { LESSONS, findLesson } from "@/lib/learn";
import { getI18n } from "@/lib/i18n/server";
import { coursesWith } from "@/lib/study/courses";

const SORTING_TABLE_LESSONS = new Set(["big-o", "quick-sort", "merge-sort", "counting-sort"]);

export function generateStaticParams() {
  return LESSONS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = findLesson(slug);
  const { t } = await getI18n();
  return { title: found ? `${found.lesson.title} · ${t.nav.learn} · Beetcode` : `${t.nav.learn} · Beetcode` };
}

// Inline markdown only: bold and `code` inside a sentence
const Inline = ({ text }: { text: string }) => (
  <ReactMarkdown components={{ p: ({ children }) => <>{children}</> }}>{text}</ReactMarkdown>
);

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = findLesson(slug);
  if (!found) notFound();
  const { lesson, category, prev, next } = found;
  const { locale, t } = await getI18n();

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/learn" className="hover:text-zinc-300">{t.nav.learn}</Link>
        <span className="mx-2">/</span>
        <Link href={`/learn#${category.id}`} className="hover:text-zinc-300">{category.title}</Link>
      </nav>

      <header className="mt-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{lesson.title}</h1>
          {lesson.important && (
            <span className="rounded bg-rose-600/20 px-2 py-0.5 text-xs font-medium text-rose-300">{t.learn.mustKnow}</span>
          )}
        </div>
        <p className="mt-2 text-lg text-zinc-400">{lesson.summary}</p>
        {t.learn.contentNote && <p className="mt-2 text-sm text-zinc-500">{t.learn.contentNote}</p>}
      </header>

      {LESSON_VIDEOS[lesson.slug] && (
        <LessonVideo src={LESSON_VIDEOS[lesson.slug]} title={lesson.title} label={t.learn.videoWalkthrough} />
      )}

      <section className="prose-beet mt-8 text-zinc-300">
        <h2 className="text-xl text-zinc-100">{t.learn.howItWorks}</h2>
        {lesson.idea.map((p, i) => (
          <ReactMarkdown key={i}>{p}</ReactMarkdown>
        ))}
      </section>

      {lesson.slug === "big-o" && <BigOChart labels={t.learn.chart} />}
      {lesson.slug === "big-o" && <NewsletterCard t={t} className="mt-6" />}
      {SORTING_TABLE_LESSONS.has(lesson.slug) && <SortingTable labels={t.learn.sorting} current={lesson.slug} />}

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{t.learn.whenToUse}</h2>
        <ul className="prose-beet mt-3 space-y-2 text-zinc-300">
          {lesson.when.map((w, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
              <span><Inline text={w} /></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{t.learn.complexity}</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="px-4 py-2 font-medium">{t.learn.operation}</th>
                <th className="px-4 py-2 font-medium">{t.learn.time}</th>
                <th className="px-4 py-2 font-medium">{t.learn.space}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {lesson.complexity.map(([op, time, space]) => (
                <tr key={op}>
                  <td className="px-4 py-2 text-zinc-300">{op}</td>
                  <td className="px-4 py-2 font-mono text-rose-300">{time}</td>
                  <td className="px-4 py-2 font-mono text-zinc-400">{space}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{t.learn.implementation}</h2>
        <p className="mt-1 text-sm text-zinc-500">{t.learn.runnable}</p>
        <div className="mt-3">
          <CodeTabs python={lesson.python} js={lesson.js} />
        </div>
      </section>

      {lesson.pitfalls && lesson.pitfalls.length > 0 && (
        <section className="mt-8 rounded-xl border border-amber-500/30 bg-amber-950/20 p-5">
          <h2 className="font-semibold text-amber-300">{t.learn.pitfalls}</h2>
          <ul className="prose-beet mt-2 space-y-2 text-sm text-zinc-300">
            {lesson.pitfalls.map((p, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-amber-400">!</span>
                <span><Inline text={p} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lesson.practice && lesson.practice.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">{t.learn.practice}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {lesson.practice.map((tag) => (
              <Link
                key={tag}
                href={`/problems?topic=${tag}`}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium hover:bg-rose-500"
              >
                {t.learn.practiceLink(t.topic(tag))}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-4">
        <LessonCompleteButton id={lesson.slug} />
        {coursesWith(lesson.slug).map((c) => (
          <Link key={c.slug} href={`/learn/course/${c.slug}`} className="text-sm text-zinc-400 hover:text-zinc-200">
            {t.study.courses.partOf} <span className="text-rose-400">{c.title[locale]}</span>
          </Link>
        ))}
      </div>

      <nav className="mt-8 grid gap-3 border-t border-zinc-800 pt-6 sm:grid-cols-2">
        {prev ? (
          <Link href={`/learn/${prev.slug}`} className="beet-lift rounded-xl border border-zinc-800 p-4 hover:border-zinc-600">
            <span className="text-xs text-zinc-500">{t.learn.previous}</span>
            <span className="mt-1 block font-medium">{prev.title}</span>
          </Link>
        ) : <span />}
        {next && (
          <Link href={`/learn/${next.slug}`} className="beet-lift rounded-xl border border-zinc-800 p-4 text-right hover:border-zinc-600">
            <span className="text-xs text-zinc-500">{t.learn.next}</span>
            <span className="mt-1 block font-medium">{next.title}</span>
          </Link>
        )}
      </nav>
    </main>
  );
}
