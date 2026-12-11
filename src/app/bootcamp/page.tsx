import Link from "next/link";
import { PROGRAMS } from "@/lib/bootcamp";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.nav.bootcamp} · Beetcode` };
}

export default async function Bootcamps() {
  const { locale, t } = await getI18n();

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{t.bootcamp.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{t.bootcamp.indexTitle}</h1>
        <p className="mt-3 text-zinc-400">{t.bootcamp.indexIntro}</p>
      </header>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {PROGRAMS.map((p) => (
          <Link
            key={p.slug}
            href={`/bootcamp/${p.slug}`}
            className="beet-lift group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition-colors hover:border-rose-500/50 hover:bg-zinc-900/60"
          >
            <h2 className="text-xl font-semibold group-hover:text-rose-300">{p.title[locale]}</h2>
            <p className="mt-2 leading-relaxed text-zinc-400">{p.tagline[locale]}</p>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="text-zinc-500">◷</dt><dd className="text-zinc-300">{t.bootcamp.format(p.days, p.hoursPerDay)}</dd></div>
              <div className="flex gap-2"><dt className="text-zinc-500">⌖</dt><dd className="text-zinc-300">{p.location[locale]}</dd></div>
            </dl>
            <p className="mt-5 text-sm font-medium text-rose-400 group-hover:text-rose-300">{t.bootcamp.viewProgram}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
