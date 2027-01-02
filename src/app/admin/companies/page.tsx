// Admin only: update the company question lists (30 days, 3 months, 6 months, all) by pasting them.
// Anyone else gets a plain 404, so the page does not even reveal that it exists.
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { COMPANIES, COMPANY_NAMES, COMPANY_PERIODS, COMPANY_UPDATED } from "@/lib/study/companies";
import CompanyImport, { type SavedList } from "@/components/admin/CompanyImport";

export const dynamic = "force-dynamic";
export const metadata = { title: "Company lists · Admin · Beetcode", robots: { index: false } };

export default async function AdminCompaniesPage({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/companies");
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) notFound();

  const [{ data: problems }, { data: saved }] = await Promise.all([
    supabase.from("problems").select("slug, title").order("order_index"),
    supabase.from("company_lists").select("company, period, slugs, updated_at"),
  ]);
  const { company } = await searchParams;

  // What each company page shows today, and where it comes from (saved here, or built into the code)
  const current: Record<string, Record<string, SavedList>> = {};
  for (const name of COMPANY_NAMES) {
    current[name] = {};
    for (const period of ["30d", "3m", "6m", "all"]) {
      const row = (saved ?? []).find((x) => x.company === name && x.period === period);
      const builtIn = period === "all" ? COMPANIES[name] : COMPANY_PERIODS[name]?.[period as "30d" | "3m" | "6m"];
      current[name][period] = row
        ? { slugs: row.slugs, updatedAt: row.updated_at, source: "saved" }
        : { slugs: builtIn ?? [], updatedAt: builtIn?.length ? COMPANY_UPDATED[name] ?? null : null, source: "built-in" };
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <h1 className="text-2xl font-semibold">Company lists</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Paste the latest list for a company and period, check the preview, then save. The company page updates at once.
      </p>
      <CompanyImport
        companies={COMPANY_NAMES}
        problems={(problems ?? []) as { slug: string; title: string }[]}
        current={current}
        initialCompany={company && COMPANY_NAMES.includes(company) ? company : "Meta"}
      />
    </main>
  );
}
