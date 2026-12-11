import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import ChatArchitecture from "@/components/ChatArchitecture";
import { DESIGN_LESSONS, findDesignLesson } from "@/lib/system-design";
import { getI18n } from "@/lib/i18n/server";
import LessonCompleteButton from "@/components/LessonCompleteButton";
import { coursesWith } from "@/lib/study/courses";

export function generateStaticParams() {
  return DESIGN_LESSONS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = findDesignLesson(slug);
  const { t } = await getI18n();
  return { title: found ? `${found.lesson.title} · ${t.nav.systemDesign} · Beetcode` : `${t.nav.systemDesign} · Beetcode` };
}

// Inline markdown only: bold, italics and `code` inside a sentence
const Inline = ({ text }: { text: string }) => (
  <ReactMarkdown components={{ p: ({ children }) => <>{children}</> }}>{text}</ReactMarkdown>
);

const Bullets = ({ items, dot = "bg-rose-500" }: { items: string[]; dot?: string }) => (
  <ul className="prose-beet space-y-2 text-zinc-300">
    {items.map((w, i) => (
      <li key={i} className="flex gap-3">
        <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
        <span><Inline text={w} /></span>
      </li>
    ))}
  </ul>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-10">
    <h2 className="text-xl font-semibold">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);

function Table({ head, rows, mono = [] }: { head: string[]; rows: string[][]; mono?: number[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-900 text-zinc-400">
          <tr>{head.map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-zinc-800">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={`px-4 py-2 align-top ${mono.includes(j) ? "font-mono text-rose-300" : j === 0 ? "text-zinc-200" : "text-zinc-400"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function DesignLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = findDesignLesson(slug);
  if (!found) notFound();
  const { lesson: l, prev, next } = found;
  const { locale, t } = await getI18n();
  const sd = t.systemDesign;

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/system-design" className="hover:text-zinc-300">{t.nav.systemDesign}</Link>
        <span className="mx-2">/</span>
        <span>{l.kind === "case-study" ? sd.caseStudies : sd.fundamentals}</span>
      </nav>

      <header className="mt-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{l.title}</h1>
          {l.important && <span className="rounded bg-rose-600/20 px-2 py-0.5 text-xs font-medium text-rose-300">{sd.mustKnow}</span>}
        </div>
        <p className="mt-2 text-lg text-zinc-400">{l.summary}</p>
      </header>

      <section className="prose-beet mt-8 text-zinc-300">
        {l.kind === "case-study" && <h2 className="text-xl text-zinc-100">{sd.overview}</h2>}
        {l.overview.map((p, i) => <ReactMarkdown key={i}>{p}</ReactMarkdown>)}
      </section>

      {l.requirements && (
        <Section title={sd.requirements}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
              <h3 className="mb-3 text-sm font-semibold text-rose-300">{sd.functional}</h3>
              <Bullets items={l.requirements.functional} />
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
              <h3 className="mb-3 text-sm font-semibold text-rose-300">{sd.nonFunctional}</h3>
              <Bullets items={l.requirements.nonFunctional} />
            </div>
          </div>
          {l.requirements.outOfScope && (
            <p className="mt-3 text-sm text-zinc-500">
              <span className="font-medium text-zinc-400">{sd.outOfScope}:</span> {l.requirements.outOfScope.join(" · ")}
            </p>
          )}
        </Section>
      )}

      {l.estimates && (
        <Section title={sd.estimates}>
          <Table head={[sd.quantity, sd.value, sd.how]} rows={l.estimates} mono={[1]} />
        </Section>
      )}

      {(l.diagram || l.components) && (
        <Section title={sd.architecture}>
          {l.diagram === "chat" && <ChatArchitecture labels={sd.diagram} />}
          {l.components && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {l.components.map((c) => (
                <div key={c.name} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                  <h3 className="font-semibold text-zinc-100">{c.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-400">{c.role}</p>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}

      {l.flows && (
        <Section title={sd.flows}>
          <div className="space-y-5">
            {l.flows.map((f) => (
              <div key={f.title} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <h3 className="font-semibold text-zinc-100">{f.title}</h3>
                <ol className="prose-beet mt-3 space-y-2.5 text-zinc-300">
                  {f.steps.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600/20 text-xs font-semibold text-rose-300">
                        {i + 1}
                      </span>
                      <span><Inline text={s} /></span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Section>
      )}

      {l.dataModel && (
        <Section title={sd.dataModel}>
          <Table head={[sd.entity, sd.store, sd.key, sd.fields]} rows={l.dataModel.map((d) => [d.name, d.store, d.key, d.fields])} mono={[0]} />
        </Section>
      )}

      {l.api && (
        <Section title={sd.api}>
          <Table head={[sd.method, sd.endpoint, sd.purpose]} rows={l.api.map((a) => [a.method, a.path, a.purpose])} mono={[0, 1]} />
        </Section>
      )}

      {l.deepDives && (
        <Section title={sd.deepDives}>
          <div className="space-y-6">
            {l.deepDives.map((d) => (
              <div key={d.title} className="prose-beet text-zinc-300">
                <h3 className="text-lg font-semibold text-zinc-100">{d.title}</h3>
                {d.body.map((p, i) => <ReactMarkdown key={i}>{p}</ReactMarkdown>)}
              </div>
            ))}
          </div>
        </Section>
      )}

      {l.tradeoffs && (
        <Section title={sd.tradeoffs}>
          <Bullets items={l.tradeoffs} />
        </Section>
      )}

      {l.pitfalls && (
        <section className="mt-10 rounded-xl border border-amber-500/30 bg-amber-950/20 p-5">
          <h2 className="font-semibold text-amber-300">{sd.pitfalls}</h2>
          <ul className="prose-beet mt-2 space-y-2 text-sm text-zinc-300">
            {l.pitfalls.map((p, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-amber-400">!</span>
                <span><Inline text={p} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {l.followUps && (
        <Section title={sd.followUps}>
          <Bullets items={l.followUps} dot="bg-zinc-500" />
        </Section>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-4">
        <LessonCompleteButton id={`sd:${l.slug}`} />
        {coursesWith(`sd:${l.slug}`).map((c) => (
          <Link key={c.slug} href={`/learn/course/${c.slug}`} className="text-sm text-zinc-400 hover:text-zinc-200">
            {t.study.courses.partOf} <span className="text-rose-400">{c.title[locale]}</span>
          </Link>
        ))}
      </div>

      <nav className="mt-8 grid gap-3 border-t border-zinc-800 pt-6 sm:grid-cols-2">
        {prev ? (
          <Link href={`/system-design/${prev.slug}`} className="beet-lift rounded-xl border border-zinc-800 p-4 hover:border-zinc-600">
            <span className="text-xs text-zinc-500">{sd.previous}</span>
            <span className="mt-1 block font-medium">{prev.title}</span>
          </Link>
        ) : <span />}
        {next && (
          <Link href={`/system-design/${next.slug}`} className="beet-lift rounded-xl border border-zinc-800 p-4 text-right hover:border-zinc-600">
            <span className="text-xs text-zinc-500">{sd.next}</span>
            <span className="mt-1 block font-medium">{next.title}</span>
          </Link>
        )}
      </nav>
    </main>
  );
}
