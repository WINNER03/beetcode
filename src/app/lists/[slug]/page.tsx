import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProblems } from "@/lib/problems";
import { findList } from "@/lib/study/lists";
import { ROADMAP } from "@/lib/study/roadmap";
import { StatusDot } from "@/components/RoadmapGraph";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import ClaimCertificate from "@/components/certificate/ClaimCertificate";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { locale, t } = await getI18n();
  const list = findList(slug);
  return { title: `${list ? list.title[locale] : t.study.studyLists} · Beetcode` };
}

const DIFF_TEXT = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" } as const;

export default async function ListPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const list = findList(slug);
  if (!list) notFound();
  const { user, rows } = await loadProblems();
  const { locale, t } = await getI18n();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const inList = new Set(list.problems);

  // Group by roadmap topic, in roadmap order
  const sections = ROADMAP.map((n) => ({
    title: n.title[locale],
    rows: n.problems.filter((s) => inList.has(s)).flatMap((s) => (bySlug.get(s) ? [bySlug.get(s)!] : [])),
  })).filter((s) => s.rows.length);

  const all = sections.flatMap((s) => s.rows);
  const solved = all.filter((r) => r.status === "solved").length;
  const next = all.find((r) => r.status !== "solved");
  let certId: string | null = null;
  if (user) {
    const { data } = await (await createClient()).from("certificates").select("id").eq("list_slug", list.slug).maybeSingle();
    certId = (data as { id: string } | null)?.id ?? null;
  }
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const defaultName = [meta.full_name, meta.name].find((v): v is string => typeof v === "string" && v.trim().length > 1) ?? "";

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <nav className="text-sm text-zinc-500">
        <Link href="/lists" className="hover:text-zinc-300">{t.study.studyLists}</Link>
      </nav>
      <header className="mt-3">
        <h1 className="text-3xl font-bold">{list.title[locale]}</h1>
        <p className="mt-2 text-lg text-zinc-400">{list.blurb[locale]}</p>
      </header>

      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {user ? (
            <span className="font-mono text-sm text-zinc-400">{t.study.solvedOf(solved, all.length)}</span>
          ) : (
            <Link href={`/login?next=/lists/${list.slug}`} className="text-sm text-rose-400 hover:text-rose-300">{t.study.signInToTrack}</Link>
          )}
          {next ? (
            <Link href={`/problems/${next.slug}`} className="truncate rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">
              {t.study.listsPage.next(next.title)}
            </Link>
          ) : all.length > 0 && (
            <span className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300">{t.study.listsPage.done}</span>
          )}
        </div>
        {user && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full rounded-full bg-rose-500" style={{ width: `${(100 * solved) / all.length}%` }} />
          </div>
        )}
      </div>

      {user && (
        <ClaimCertificate list={list.slug} total={all.length} complete={all.length > 0 && solved === all.length} certId={certId} defaultName={defaultName} />
      )}

      {sections.map((s) => {
        const done = s.rows.filter((r) => r.status === "solved").length;
        return (
          <section key={s.title} className="mt-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-semibold">{s.title}</h2>
              {user && <span className="font-mono text-xs text-zinc-500">{done} / {s.rows.length}</span>}
            </div>
            <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
              {s.rows.map((r) => (
                <li key={r.slug}>
                  <Link href={`/problems/${r.slug}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-zinc-800/50">
                    <StatusDot status={r.status} />
                    <span className="flex-1 font-medium">{r.title}</span>
                    <span className={`text-sm font-semibold ${DIFF_TEXT[r.difficulty]}`}>{t.difficulty[r.difficulty]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
