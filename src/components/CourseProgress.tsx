"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";
import { useLessonProgress } from "@/lib/study/useLessonProgress";

export type CourseItemView = { id: string; title: string; href: string; summary: string };
export type CourseView = {
  slug: string;
  title: string;
  level: string;
  blurb: string;
  modules: { title: string; items: CourseItemView[] }[];
};

const allItems = (c: CourseView) => c.modules.flatMap((m) => m.items);

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
      <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Course cards on the Learn page, each with the reader's progress */
export function CourseCards({ courses }: { courses: CourseView[] }) {
  const { t } = useI18n();
  const { done } = useLessonProgress();
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      {courses.map((c) => {
        const items = allItems(c);
        const count = items.filter((i) => done.has(i.id)).length;
        return (
          <Link
            key={c.slug}
            href={`/learn/course/${c.slug}`}
            className="beet-lift group flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-rose-500/50"
          >
            <span className="w-fit rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-zinc-300">{c.level}</span>
            <h3 className="mt-3 text-lg font-semibold group-hover:text-rose-300">{c.title}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-zinc-400">{c.blurb}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
              <span>{t.study.courses.lessons(items.length)}</span>
              <span className="font-mono">{t.study.courses.done(count, items.length)}</span>
            </div>
            <div className="mt-2"><Bar pct={items.length ? (100 * count) / items.length : 0} /></div>
          </Link>
        );
      })}
    </div>
  );
}

/** A course's modules and lessons with checkmarks, plus a resume button */
export function CourseOutline({ course }: { course: CourseView }) {
  const { t } = useI18n();
  const { done, ready } = useLessonProgress();
  const items = allItems(course);
  const count = items.filter((i) => done.has(i.id)).length;
  const next = items.find((i) => !done.has(i.id));

  return (
    <>
      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-sm text-zinc-400">{t.study.courses.done(count, items.length)}</span>
          {ready && (next ? (
            <Link href={next.href} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">
              {count === 0 ? t.study.courses.start : t.study.courses.resume(next.title)}
            </Link>
          ) : (
            <span className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300">{t.study.courses.finished}</span>
          ))}
        </div>
        <div className="mt-3"><Bar pct={items.length ? (100 * count) / items.length : 0} /></div>
      </div>

      {course.modules.map((m, mi) => (
        <section key={m.title} className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-500">{t.study.courses.module(mi + 1)}</p>
          <h2 className="mt-1 text-xl font-semibold">{m.title}</h2>
          <ol className="mt-3 divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
            {m.items.map((item) => {
              const isDone = done.has(item.id);
              return (
                <li key={item.id}>
                  <Link href={item.href} className="flex items-start gap-4 px-5 py-4 hover:bg-zinc-800/50">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        isDone ? "bg-emerald-500 text-zinc-950" : "border-2 border-zinc-700"
                      }`}
                    >
                      {isDone && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium">{item.title}</span>
                      <span className="mt-0.5 block text-sm text-zinc-400">{item.summary}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}
