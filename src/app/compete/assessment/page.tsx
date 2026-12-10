import Link from "next/link";
import { AssessmentHome } from "@/components/compete/Assessment";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.compete.assessment.title} · Beetcode` };
}

export default async function AssessmentPage() {
  const { t } = await getI18n();
  const a = t.compete.assessment;
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/compete" className="text-sm text-zinc-500 hover:text-zinc-300">← {t.compete.back}</Link>
      <h1 className="mt-3 text-3xl font-bold">{a.title}</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">{a.intro}</p>
      <div className="mt-8"><AssessmentHome /></div>
    </main>
  );
}
