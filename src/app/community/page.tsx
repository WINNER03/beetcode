import Link from "next/link";
import DiscussionBoard, { type Filter } from "@/components/community/DiscussionBoard";
import { CATEGORIES, isCategory } from "@/lib/community";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.community.title} · Beetcode` };
}

export default async function Community({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c: param } = await searchParams;
  const { t } = await getI18n();
  const c = t.community;
  const filter: Filter = isCategory(param) || param === "problems" ? param : "all";
  const tabs: [Filter, string][] = [
    ["all", c.all],
    ...CATEGORIES.map((k): [Filter, string] => [k, c.categories[k]]),
    ["problems", c.problemThreads],
  ];

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{c.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold">{c.title}</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">{c.intro}</p>
      </header>

      <nav className="mt-8 flex gap-2 overflow-x-auto pb-1 text-sm">
        {tabs.map(([id, label]) => (
          <Link
            key={id}
            href={id === "all" ? "/community" : `/community?c=${id}`}
            className={`shrink-0 rounded-full border px-3 py-1 ${filter === id ? "border-rose-500 bg-rose-500/10 text-rose-300" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {filter === "problems" && <p className="mt-3 text-sm text-zinc-500">{c.problemThreadsNote}</p>}

      <div className="mt-6">
        <DiscussionBoard key={filter} filter={filter} loginNext={filter === "all" ? "/community" : `/community?c=${filter}`} />
      </div>
    </main>
  );
}
