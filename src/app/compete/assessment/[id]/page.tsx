import Link from "next/link";
import { notFound } from "next/navigation";
import { AssessmentRoom } from "@/components/compete/Assessment";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.compete.assessment.title} · Beetcode` };
}

export default async function AssessmentRun({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { t } = await getI18n();
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/compete/assessment" className="text-sm text-zinc-500 hover:text-zinc-300">← {t.compete.assessment.title}</Link>
      <div className="mt-4"><AssessmentRoom id={Number(id)} /></div>
    </main>
  );
}
