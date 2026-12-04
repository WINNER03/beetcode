"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export type ProblemRow = {
  id: number;
  slug: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  order_index: number;
  status: string | null;
  acceptance: number | null;
};

const DIFFS = [
  { id: "easy", label: "Easy", text: "text-emerald-400", tile: "bg-emerald-600", blurb: "Warm up on the fundamentals" },
  { id: "medium", label: "Medium", text: "text-amber-400", tile: "bg-amber-600", blurb: "The core of every interview" },
  { id: "hard", label: "Hard", text: "text-red-400", tile: "bg-red-700", blurb: "For when you want a real fight" },
] as const;

const SIDEBAR_TOPICS = 10;

const ACRONYMS = new Set(["dfs", "bfs"]);
export const topicLabel = (tag: string) =>
  tag.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");

type Props = {
  problems: ProblemRow[];
  signedIn: boolean;
  initialTopic?: string;
  initialDifficulty?: string;
};

export default function PracticeBoard({ problems, signedIn, initialTopic = "", initialDifficulty = "all" }: Props) {
  const router = useRouter();
  const [diff, setDiff] = useState(initialDifficulty);
  const [topic, setTopic] = useState(initialTopic);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"topic" | "order">("topic");
  const [menuOpen, setMenuOpen] = useState(true);
  const [allTopics, setAllTopics] = useState(false);

  // Every tag with its problem count, most common first
  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of problems) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [problems]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return problems.filter((p) =>
      (diff === "all" || p.difficulty === diff) &&
      (!topic || p.tags.includes(topic)) &&
      (!term || p.title.toLowerCase().includes(term) || p.tags.some((t) => t.includes(term))),
    );
  }, [problems, diff, topic, q]);

  // Sections of the table: one per main topic, or a single flat list
  const sections = useMemo(() => {
    if (topic) return [{ name: topicLabel(topic), rows: shown }];
    if (view === "order") return [{ name: "All problems", rows: shown }];
    const groups = new Map<string, ProblemRow[]>();
    for (const p of shown) {
      const key = p.tags[0] ?? "other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    return [...groups.entries()].map(([key, rows]) => ({ name: topicLabel(key), rows }));
  }, [shown, topic, view]);

  const solved = problems.filter((p) => p.status === "solved").length;
  const attempted = problems.filter((p) => p.status === "attempted").length;

  const pickRandom = () => {
    const pool = shown.filter((p) => p.status !== "solved");
    const from = pool.length ? pool : shown;
    if (from.length) router.push(`/problems/${from[Math.floor(Math.random() * from.length)].slug}`);
  };

  const heading = topic ? topicLabel(topic) : diff === "all" ? "Battle Ground" : DIFFS.find((d) => d.id === diff)!.label;
  const visibleTopics = allTopics ? topics : topics.slice(0, SIDEBAR_TOPICS);

  const menuItem = (active: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
      active ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
    }`;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 lg:flex-row">
      {/* ---------- Menu ---------- */}
      {menuOpen ? (
        <aside className="h-fit shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-3 lg:sticky lg:top-6 lg:w-64">
          <div className="flex items-center justify-between border-b border-zinc-800 px-2 pb-3 pt-1">
            <span className="font-semibold">Menu</span>
            <button onClick={() => setMenuOpen(false)} title="Hide menu" aria-label="Hide menu" className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v14M20 12H9M13 8l-4 4 4 4" /></svg>
            </button>
          </div>

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">Problems</p>
          <button className={menuItem(diff === "all" && !topic)} onClick={() => { setDiff("all"); setTopic(""); }}>
            <span>All problems</span><span className="text-xs text-zinc-500">{problems.length}</span>
          </button>
          {DIFFS.map((d) => (
            <button key={d.id} className={menuItem(diff === d.id)} onClick={() => setDiff(diff === d.id ? "all" : d.id)}>
              <span className={diff === d.id ? d.text : ""}>{d.label}</span>
              <span className="text-xs text-zinc-500">{problems.filter((p) => p.difficulty === d.id).length}</span>
            </button>
          ))}

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">Topics</p>
          {visibleTopics.map(([tag, n]) => (
            <button key={tag} className={menuItem(topic === tag)} onClick={() => setTopic(topic === tag ? "" : tag)}>
              <span>{topicLabel(tag)}</span><span className="text-xs text-zinc-500">{n}</span>
            </button>
          ))}
          {topics.length > SIDEBAR_TOPICS && (
            <button className="w-full px-3 py-2 text-left text-sm text-rose-400 hover:text-rose-300" onClick={() => setAllTopics(!allTopics)}>
              {allTopics ? "Show fewer" : `Show all ${topics.length} topics`}
            </button>
          )}
        </aside>
      ) : (
        <button
          onClick={() => setMenuOpen(true)} title="Show menu" aria-label="Show menu"
          className="h-fit w-fit shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-400 hover:text-zinc-100 lg:sticky lg:top-6"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      )}

      {/* ---------- Main column ---------- */}
      <div className="min-w-0 flex-1">
        <div className="grid gap-4 sm:grid-cols-3">
          {DIFFS.map((d) => {
            const count = problems.filter((p) => p.difficulty === d.id).length;
            const active = diff === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setDiff(active ? "all" : d.id)}
                className={`flex items-center gap-4 rounded-2xl border bg-zinc-900 p-4 text-left transition-colors hover:border-zinc-600 ${active ? "border-rose-500" : "border-zinc-800"}`}
              >
                <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-bold ${d.tile}`}>{count}</span>
                <span>
                  <span className="block font-semibold">{d.label} problems</span>
                  <span className="block text-sm text-zinc-400">{d.blurb}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
          <div className="min-w-0">
            <h1 className="text-5xl font-bold tracking-tight">
              {heading}<span className="text-rose-500">.</span>
            </h1>
            <p className="mt-4 max-w-md text-zinc-400">
              {topic || diff !== "all"
                ? `${shown.length} of your ${problems.length} hand-picked problems.`
                : `${problems.length} hand-picked problems. Write the function, run it, submit it.`}
            </p>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3">
            <Tile label="Solved" value={signedIn ? `${solved}/${problems.length}` : "–"} dot="bg-emerald-500" />
            <Tile label="Attempted" value={signedIn ? String(attempted) : "–"} dot="bg-amber-500" />
            <Tile label="To go" value={signedIn ? String(problems.length - solved) : String(problems.length)} dot="bg-rose-500" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-sm font-medium">
            {([["topic", "By topic"], ["order", "In order"]] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`rounded-lg px-4 py-2 ${view === id ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {(topic || diff !== "all") && (
            <button onClick={() => { setTopic(""); setDiff("all"); }} className="text-sm text-rose-400 hover:text-rose-300">
              Clear filters ✕
            </button>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search problems"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-3 outline-none placeholder:text-zinc-500 focus:border-rose-500"
            />
          </div>
          <button
            onClick={pickRandom} title="Pick a random problem" aria-label="Pick a random problem"
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-zinc-400 hover:text-zinc-100"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
          </button>
        </div>

        {sections.map((s) => (
          <section key={s.name} className="mt-8">
            <h2 className="mb-3 text-center font-semibold">{s.name}</h2>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-4 border-b border-zinc-800 px-6 py-4 text-xs font-medium uppercase tracking-wide text-zinc-400">
                <span className="w-14">Status</span>
                <span className="flex-1">Problem</span>
                <span className="hidden w-24 text-right sm:inline">Acceptance</span>
                <span className="w-20 text-right">Difficulty</span>
              </div>
              <ul className="divide-y divide-zinc-800">
                {s.rows.map((p) => {
                  const d = DIFFS.find((x) => x.id === p.difficulty)!;
                  return (
                    <li key={p.id}>
                      <Link href={`/problems/${p.slug}`} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-800/50">
                        <span className="flex w-14 justify-start pl-2">
                          <StatusMark status={p.status} />
                        </span>
                        <span className="flex-1 font-medium">
                          <span className="mr-2 text-zinc-500">{p.order_index}.</span>{p.title}
                        </span>
                        <span className="hidden w-24 text-right text-sm text-zinc-400 sm:inline" title="Acceptance rate">
                          {p.acceptance == null ? "–" : `${p.acceptance.toFixed(1)}%`}
                        </span>
                        <span className={`w-20 text-right text-sm font-semibold ${d.text}`}>{d.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))}
        {!shown.length && (
          <p className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-8 text-center text-zinc-500">No problems match.</p>
        )}
      </div>
    </div>
  );
}

function Tile({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
        <span className={`h-2 w-2 rounded-full ${dot}`} />{label}
      </p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

function StatusMark({ status }: { status: string | null }) {
  if (status === "solved") {
    return (
      <span title="Solved" className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
      </span>
    );
  }
  if (status === "attempted") {
    return <span title="Attempted" className="h-6 w-6 rounded-full border-2 border-amber-500 bg-amber-500/20" />;
  }
  return <span title="Not started" className="h-6 w-6 rounded-full border-2 border-zinc-700" />;
}
