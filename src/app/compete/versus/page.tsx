import Link from "next/link";
import { VersusHome } from "@/components/compete/Versus";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.compete.versus.title} · Beetcode` };
}

export default async function VersusPage() {
  const { t } = await getI18n();
  const v = t.compete.versus;
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/compete" className="text-sm text-zinc-500 hover:text-zinc-300">← {t.compete.back}</Link>
      <h1 className="mt-3 text-3xl font-bold">{v.title}</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">{v.intro}</p>
      <div className="mt-8"><VersusHome /></div>
    </main>
  );
}
