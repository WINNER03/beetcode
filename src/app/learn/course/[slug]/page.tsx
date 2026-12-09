import Link from "next/link";
import { notFound } from "next/navigation";
import { COURSES, courseView, findCourse } from "@/lib/study/courses";
import { CourseOutline } from "@/components/CourseProgress";
import { getI18n } from "@/lib/i18n/server";

export function generateStaticParams() {
  return COURSES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const course = findCourse(slug);
  return { title: course ? `${course.title[locale]} · Beetcode` : `${t.study.courses.title} · Beetcode` };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = findCourse(slug);
  if (!course) notFound();
  const { locale, t } = await getI18n();
  const view = courseView(course, locale);

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/learn" className="hover:text-zinc-300">{t.nav.learn}</Link>
        <span className="mx-2">/</span>
        <Link href="/learn#courses" className="hover:text-zinc-300">{t.study.courses.allCourses}</Link>
      </nav>
      <header className="mt-3">
        <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-zinc-300">{view.level}</span>
        <h1 className="mt-3 text-3xl font-bold">{view.title}</h1>
        <p className="mt-2 text-lg text-zinc-400">{view.blurb}</p>
      </header>
      <CourseOutline course={view} />
    </main>
  );
}
