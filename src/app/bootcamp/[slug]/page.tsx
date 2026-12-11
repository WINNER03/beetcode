import Link from "next/link";
import { notFound } from "next/navigation";
import { PROGRAMS, findProgram } from "@/lib/bootcamp";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import PrereqChecklist from "@/components/PrereqChecklist";

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = findProgram(slug);
  const { locale, t } = await getI18n();
  return { title: program ? `${program.title[locale]} · Beetcode` : `${t.nav.bootcamp} · Beetcode` };
}

const Bullet = () => <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />;

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = findProgram(slug);
  if (!program) notFound();

  const { locale, t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const b = t.bootcamp;

  const facts: [string, string][] = [
    [b.formatLabel, b.format(program.days, program.hoursPerDay)],
    [b.preWork, program.preWork[locale]],
    [b.location, program.location[locale]],
    [b.dates, program.dates?.[locale] ?? b.datesTba],
    [b.participants, program.participants[locale]],
    [b.finalActivity, program.finalActivity[locale]],
  ];

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/bootcamp" className="hover:text-zinc-300">{t.nav.bootcamp}</Link>
      </nav>

      <header className="mt-3 max-w-3xl">
        <h1 className="text-3xl font-bold leading-tight">{program.title[locale]}</h1>
        <p className="mt-3 text-lg text-zinc-300">{program.tagline[locale]}</p>
        <p className="mt-3 leading-relaxed text-zinc-400">{program.summary[locale]}</p>
      </header>

      <section className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-zinc-900 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
            <p className="mt-1 text-zinc-200">{value}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold">{b.outcomes}</h2>
            <ul className="mt-3 space-y-2 text-zinc-300">
              {program.outcomes.map((o, i) => (
                <li key={i} className="flex gap-3"><Bullet /><span>{o[locale]}</span></li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold">{b.prerequisites}</h2>
            <ul className="mt-3 space-y-2 text-zinc-300">
              {program.prerequisites.map((p, i) => (
                <li key={i} className="flex gap-3"><Bullet /><span>{p[locale]}</span></li>
              ))}
            </ul>
          </section>
        </div>
        <PrereqChecklist programSlug={program.slug} items={program.preWorkChecklist} signedIn={!!user} />
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold">{b.schedule}</h2>
        <div className="mt-4 space-y-6">
          {program.schedule.map((day, d) => (
            <article key={d} id={`day-${d + 1}`} className="scroll-mt-20 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
              <header className="flex flex-wrap items-center gap-3 border-b border-zinc-800 px-5 py-4">
                <span className="rounded-md bg-rose-600 px-2 py-0.5 text-sm font-semibold text-white">{b.day(d + 1)}</span>
                <h3 className="text-lg font-semibold">{day.title[locale]}</h3>
                {day.noAi && (
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300">{b.noAi}</span>
                )}
              </header>

              <ol className="divide-y divide-zinc-800">
                {day.sessions.map((s, i) => (
                  <li key={i} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-6">
                    <span className="w-28 shrink-0 font-mono text-sm text-rose-300">{s.start}–{s.end}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <p className="text-zinc-100">{s.title[locale]}</p>
                        <span className="shrink-0 text-xs text-zinc-500">{s.format[locale]}</span>
                      </div>
                      {s.related && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {s.related.map((r) => (
                            <Link
                              key={r.href}
                              href={r.href}
                              className="rounded-full border border-zinc-700 px-2.5 py-0.5 text-xs text-zinc-400 hover:border-rose-500/50 hover:text-rose-300"
                            >
                              {r.label[locale]}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              {(day.notes || day.rule || day.takeHome) && (
                <div className="space-y-4 border-t border-zinc-800 bg-zinc-950/40 px-5 py-4">
                  {day.notes?.map((n, i) => {
                    const List = n.ordered ? "ol" : "ul";
                    return (
                      <div key={i}>
                        <p className="font-semibold">{n.title[locale]}</p>
                        <List className={`mt-2 space-y-1 text-sm text-zinc-300 ${n.ordered ? "list-decimal pl-5 marker:text-rose-400" : ""}`}>
                          {n.items.map((item, k) => <li key={k}>{item[locale]}</li>)}
                        </List>
                      </div>
                    );
                  })}
                  {day.rule && (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-sm font-medium text-amber-200">
                      <span className="mr-2 text-amber-400">!</span>{day.rule[locale]}
                    </p>
                  )}
                  {day.takeHome && (
                    <p className="text-sm text-zinc-300">
                      <span className="font-semibold text-zinc-100">{b.takeHome}: </span>{day.takeHome[locale]}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <section id="hackathon" className="mt-12 scroll-mt-20">
        <h2 className="text-2xl font-semibold">{b.hackathon}</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold">{b.theme}</h3>
              <p className="mt-1 text-zinc-300">{program.hackathon.theme[locale]}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {program.hackathon.examples.map((e, i) => (
                  <span key={i} className="rounded-full border border-rose-500/40 bg-rose-950/60 px-3 py-1 text-sm text-rose-200">{e[locale]}</span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold">{b.rules}</h3>
              <ul className="mt-2 space-y-2 text-zinc-300">
                {program.hackathon.rules.map((r, i) => (
                  <li key={i} className="flex gap-3"><Bullet /><span>{r[locale]}</span></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="font-semibold">{b.judging}</h3>
            <ul className="mt-4 space-y-4">
              {program.hackathon.judging.map((c) => (
                <li key={c.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-zinc-300">{c.label[locale]}</span>
                    <span className="font-mono text-rose-300">{c.weight}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${c.weight}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-xl font-semibold">{b.certificate}</h2>
        <p className="mt-1 text-sm text-zinc-400">{b.certificateIntro}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {program.certificate.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-600/20 text-sm font-semibold text-rose-300">{i + 1}</span>
              <span className="text-zinc-200">{c.label[locale]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 border-t border-zinc-800 pt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{b.partners}</h2>
        <div className="mt-4 flex flex-wrap gap-4">
          {program.partners.length
            ? program.partners.map((p) => {
                const body = p.logo
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={p.logo} alt={p.name} className="h-12 w-auto object-contain" />
                  : <span className="text-zinc-300">{p.name}</span>;
                return p.href ? (
                  <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" className="beet-lift flex h-20 items-center rounded-xl border border-zinc-800 px-6 hover:border-zinc-600">{body}</a>
                ) : (
                  <span key={p.name} className="flex h-20 items-center rounded-xl border border-zinc-800 px-6">{body}</span>
                );
              })
            : [1, 2, 3].map((n) => (
                <span key={n} className="flex h-20 w-40 items-center justify-center rounded-xl border border-dashed border-zinc-700 text-xs text-zinc-600">
                  {b.partnerPlaceholder}
                </span>
              ))}
        </div>
      </section>
    </main>
  );
}
