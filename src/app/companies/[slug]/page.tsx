import Link from "next/link";
import { notFound } from "next/navigation";
import { loadProblems } from "@/lib/problems";
import { COMPANIES, COMPANY_PERIODS, COMPANY_UPDATED, findCompany, PERIODS } from "@/lib/study/companies";
import CompanyBoard, { type PeriodList } from "@/components/CompanyBoard";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t } = await getI18n();
  return { title: `${findCompany(slug) ?? t.study.companies} · Beetcode` };
}

export default async function CompanyPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const { slug } = await params;
  const { period } = await searchParams;
  const name = findCompany(slug);
  if (!name) notFound();
  const { supabase, user, rows } = await loadProblems();

  // Lists saved from /admin/companies win over the built-in ones in companies.ts
  const [{ data: saved }, { data: admin }] = await Promise.all([
    supabase.from("company_lists").select("period, slugs, updated_at").eq("company", name),
    user ? supabase.rpc("is_admin") : Promise.resolve({ data: false }),
  ]);
  const savedBy = new Map(((saved ?? []) as { period: string; slugs: string[]; updated_at: string }[]).map((x) => [x.period, x]));
  const builtIn = COMPANY_PERIODS[name] ?? {};
  const slugsFor = (p: string) => savedBy.get(p)?.slugs ?? (p === "all" ? COMPANIES[name] : builtIn[p as keyof typeof builtIn]) ?? [];

  // Each period's list, in reported order; "all" is the company's full list
  const lists: PeriodList[] = [
    ...PERIODS.filter((p) => slugsFor(p).length).map((p) => ({ id: p as string, slugs: slugsFor(p) })),
    { id: "all", slugs: slugsFor("all") },
  ];
  const latest = [...savedBy.values()].map((x) => x.updated_at.slice(0, 10)).sort().pop();
  const updated = [latest, COMPANY_UPDATED[name]].filter(Boolean).sort().pop() ?? null;
  const start = lists.some((l) => l.id === period) ? period! : lists[0].id;

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6">
      {admin === true && (
        <p className="mb-3 text-right text-sm">
          <Link href={`/admin/companies?company=${encodeURIComponent(name)}`} className="text-rose-400 hover:underline">✎ Update these lists</Link>
        </p>
      )}
      <CompanyBoard
        name={name}
        problems={rows}
        lists={lists}
        initialPeriod={start}
        updated={updated}
        signedIn={!!user}
      />
    </main>
  );
}
