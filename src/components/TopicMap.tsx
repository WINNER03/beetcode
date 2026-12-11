import Link from "next/link";
import { dictionaries } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export type TopicProgress = { total: number; solved: number };

// Layout of the topic map. Each node filters the problem list by its tag.
const W = 176;
const H = 68;
const NODES = [
  { tag: "array", x: 212, y: 0 },
  { tag: "two-pointers", x: 79, y: 112 },
  { tag: "stack", x: 345, y: 112 },
  { tag: "linked-list", x: 12, y: 224 },
  { tag: "binary-search", x: 212, y: 224 },
  { tag: "sliding-window", x: 412, y: 224 },
  { tag: "tree", x: 212, y: 336 },
  { tag: "heap", x: 12, y: 448 },
  { tag: "backtracking", x: 212, y: 448 },
  { tag: "graph", x: 412, y: 448 },
] as const;

// English node labels that read better than the raw tag
const EN_LABELS: Record<string, string> = { array: "Arrays", tree: "Trees", graph: "Graphs" };

const EDGES: [string, string][] = [
  ["array", "two-pointers"], ["array", "stack"],
  ["two-pointers", "linked-list"], ["two-pointers", "binary-search"], ["two-pointers", "sliding-window"],
  ["linked-list", "tree"], ["binary-search", "tree"],
  ["tree", "heap"], ["tree", "backtracking"], ["tree", "graph"],
];

// Elbow connector with rounded corners, from the bottom of one node to the top of another
function elbow(x1: number, y1: number, x2: number, y2: number) {
  const mid = (y1 + y2) / 2;
  if (x1 === x2) return `M${x1},${y1} V${y2}`;
  const r = 8;
  const dir = x2 > x1 ? 1 : -1;
  return `M${x1},${y1} V${mid - r} Q${x1},${mid} ${x1 + dir * r},${mid} H${x2 - dir * r} Q${x2},${mid} ${x2},${mid + r} V${y2}`;
}

export default function TopicMap({ progress, active, locale }: { progress: Record<string, TopicProgress>; active?: string; locale: Locale }) {
  const t = dictionaries[locale];
  const label = (tag: string) => (locale === "en" && EN_LABELS[tag]) || t.topic(tag);
  const byTag = new Map<string, (typeof NODES)[number]>(NODES.map((n) => [n.tag, n]));
  return (
    <svg viewBox="-4 -4 608 528" className="w-full max-w-xl" role="group" aria-label={t.topicMap.label}>
      {EDGES.map(([a, b]) => {
        const p = byTag.get(a)!;
        const c = byTag.get(b)!;
        return (
          <path
            key={`${a}-${b}`}
            d={elbow(p.x + W / 2, p.y + H, c.x + W / 2, c.y)}
            fill="none"
            className="stroke-zinc-600"
            strokeWidth={2}
          />
        );
      })}
      {NODES.map((n) => {
        const { total, solved } = progress[n.tag] ?? { total: 0, solved: 0 };
        const barW = W - 24;
        const isActive = active === n.tag;
        return (
          <Link key={n.tag} href={`/problems?topic=${n.tag}`} className="group">
            <title>{t.topicMap.solved(label(n.tag), solved, total)}</title>
            <rect
              x={n.x} y={n.y} width={W} height={H} rx={12}
              className={`transition-colors group-hover:fill-rose-900 ${isActive ? "fill-rose-900 stroke-rose-400" : "fill-rose-950 stroke-rose-500/50"}`}
              strokeWidth={1.5}
            />
            <text
              x={n.x + W / 2} y={n.y + 30} textAnchor="middle"
              className="fill-zinc-100 text-[17px] font-semibold"
            >
              {label(n.tag)}
            </text>
            <rect x={n.x + 12} y={n.y + 46} width={barW} height={7} rx={3.5} className="beet-track fill-zinc-100" />
            {solved > 0 && (
              <rect
                x={n.x + 12} y={n.y + 46} height={7} rx={3.5} className="fill-rose-500"
                width={Math.max(7, (barW * solved) / Math.max(total, 1))}
              />
            )}
          </Link>
        );
      })}
    </svg>
  );
}
