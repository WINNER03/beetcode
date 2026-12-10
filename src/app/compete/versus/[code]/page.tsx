import Link from "next/link";
import { notFound } from "next/navigation";
import { VersusRoom } from "@/components/compete/Versus";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.compete.versus.title} · Beetcode` };
}

export default async function VersusMatch({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[0-9A-Fa-f]{6}$/.test(code)) notFound();
  const { t } = await getI18n();
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/compete/versus" className="text-sm text-zinc-500 hover:text-zinc-300">← {t.compete.versus.title}</Link>
      <div className="mt-4"><VersusRoom code={code.toUpperCase()} /></div>
    </main>
  );
}
