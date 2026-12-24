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
  const { user, rows } = await loadProblems();

  // Each period's list, in reported order; "all" is the company's full list
  const periods = COMPANY_PERIODS[name] ?? {};
  const lists: PeriodList[] = [
    ...PERIODS.filter((p) => periods[p]?.length).map((p) => ({ id: p as string, slugs: periods[p]! })),
    { id: "all", slugs: COMPANIES[name] },
  ];
  const start = lists.some((l) => l.id === period) ? period! : lists[0].id;

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6">
      <CompanyBoard
        name={name}
        problems={rows}
        lists={lists}
        initialPeriod={start}
        updated={COMPANY_UPDATED[name] ?? null}
        signedIn={!!user}
      />
    </main>
  );
}
