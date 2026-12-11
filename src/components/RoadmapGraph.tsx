"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

export type RoadmapProblem = { slug: string; title: string; difficulty: "easy" | "medium" | "hard"; status: string | null };
export type RoadmapNodeView = {
  id: string;
  title: string;
  x: number;
  y: number;
  after: string[];
  lessons: { slug: string; title: string }[];
  problems: RoadmapProblem[];
};

const DIFF_TEXT = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" } as const;
const ROW = 118; // px between rows
const NODE_H = 66; // px

// Node centre: columns 0–4 spread across the width, rows stacked
const cx = (x: number) => 10 + x * 20; // percent
const cy = (y: number) => 24 + y * ROW + NODE_H / 2; // px

const solvedIn = (n: RoadmapNodeView) => n.problems.filter((p) => p.status === "solved").length;

export default function RoadmapGraph({ nodes, signedIn }: { nodes: RoadmapNodeView[]; signedIn: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  const node = nodes.find((n) => n.id === open) ?? null;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const height = 24 * 2 + (Math.max(...nodes.map((n) => n.y)) + 1) * ROW - (ROW - NODE_H);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const nodeButton = (n: RoadmapNodeView, extra = "") => {
    const s = solvedIn(n);
    const total = n.problems.length;
    const complete = signedIn && total > 0 && s === total;
    return (
      <button
        key={n.id}
        onClick={() => setOpen(n.id)}
        className={`beet-lift flex flex-col justify-center rounded-xl border bg-zinc-900 px-3 py-2 text-left transition-colors hover:border-rose-500 hover:bg-zinc-800 ${
          complete ? "border-emerald-500/70" : s > 0 ? "border-rose-500/60" : "border-zinc-700"
        } ${open === n.id ? "ring-2 ring-rose-500" : ""} ${extra}`}
      >
        <span className="truncate text-sm font-semibold">{n.title}</span>
        <span className="mt-1.5 h-1 overflow-hidden rounded-full bg-zinc-800">
          <span
            className={`block h-full rounded-full ${complete ? "bg-emerald-500" : "bg-rose-500"}`}
            style={{ width: `${total ? (100 * s) / total : 0}%` }}
          />
        </span>
        <span className="mt-1 font-mono text-[11px] text-zinc-500">{signedIn ? `${s} / ${total}` : t.study.problemsCount(total)}</span>
      </button>
    );
  };

  return (
    <div className="relative">
      {/* Wide screens: the dependency graph */}
      <div className="relative mx-auto hidden max-w-5xl md:block" style={{ height }}>
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
          {nodes.flatMap((n) =>
            n.after.map((pid) => {
              const p = byId.get(pid)!;
              const x1 = cx(p.x), y1 = cy(p.y) + NODE_H / 2, x2 = cx(n.x), y2 = cy(n.y) - NODE_H / 2;
              const mid = (y1 + y2) / 2;
              return (
                <path
                  key={`${pid}-${n.id}`}
                  d={`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`}
                  fill="none"
                  className="stroke-zinc-600"
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                />
              );
            }),
          )}
        </svg>
        {nodes.map((n) => (
          <div
            key={n.id}
            className="absolute w-[18%] min-w-[130px] -translate-x-1/2"
            style={{ left: `${cx(n.x)}%`, top: cy(n.y) - NODE_H / 2, height: NODE_H }}
          >
            {nodeButton(n, "h-full w-full")}
          </div>
        ))}
      </div>

      {/* Phones: the same topics as a list, in learning order */}
      <div className="grid gap-2 md:hidden">
        {[...nodes].sort((a, b) => a.y - b.y || a.x - b.x).map((n) => nodeButton(n, "w-full"))}
      </div>

      {/* Topic drawer */}
      {node && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onClick={() => setOpen(null)}>
          <aside
            role="dialog"
            aria-label={node.title}
            className="h-full w-full max-w-md overflow-y-auto border-l border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{node.title}</h2>
                <p className="mt-1 font-mono text-sm text-zinc-400">
                  {signedIn ? t.study.solvedOf(solvedIn(node), node.problems.length) : t.study.problemsCount(node.problems.length)}
                </p>
              </div>
              <button onClick={() => setOpen(null)} aria-label={t.study.roadmapPage.close} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>

            {node.lessons.length > 0 && (
              <section className="mt-6">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.study.roadmapPage.learnFirst}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {node.lessons.map((l) => (
                    <Link key={l.slug} href={`/learn/${l.slug}`} className="rounded-full border border-rose-500/40 bg-rose-950/60 px-3 py-1 text-sm text-rose-200 hover:bg-rose-900">
                      {l.title}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.study.roadmapPage.problems}</h3>
              <ul className="mt-2 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
                {node.problems.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/problems/${p.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/60">
                      <StatusDot status={p.status} />
                      <span className="flex-1 text-sm font-medium">{p.title}</span>
                      <span className={`text-xs font-semibold ${DIFF_TEXT[p.difficulty]}`}>{t.difficulty[p.difficulty]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {node.problems.find((p) => p.status !== "solved") && (
              <Link
                href={`/problems/${node.problems.find((p) => p.status !== "solved")!.slug}`}
                className="mt-6 block rounded-lg bg-rose-600 px-4 py-2.5 text-center font-medium hover:bg-rose-500"
              >
                {t.study.roadmapPage.start}
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export function StatusDot({ status }: { status: string | null }) {
  if (status === "solved") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
      </span>
    );
  }
  if (status === "attempted") return <span className="h-5 w-5 shrink-0 rounded-full border-2 border-amber-500 bg-amber-500/20" />;
  return <span className="h-5 w-5 shrink-0 rounded-full border-2 border-zinc-700" />;
}
