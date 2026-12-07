import Link from "next/link";

// Time and space complexity of common sorting algorithms, colour-rated like the Big-O chart.
// k = range of key values (counting, bucket) or number of digits (radix).

type Rating = "excellent" | "good" | "fair" | "bad";

const RATING: Record<string, Rating> = {
  "1": "excellent", "log n": "excellent", "n": "good", "n + k": "good", "nk": "good", "k": "good",
  "n log n": "fair", "n log² n": "bad", "n²": "bad",
};

const STYLE: Record<Rating, string> = {
  excellent: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  good: "border-lime-400/40 bg-lime-400/10 text-lime-300",
  fair: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  bad: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

// [name, lesson slug or null, best, average, worst, extra space, stable]
const ROWS: [string, string | null, string, string, string, string, boolean][] = [
  ["Quick sort",     "quick-sort",    "n log n", "n log n",  "n²",       "log n", false],
  ["Merge sort",     "merge-sort",    "n log n", "n log n",  "n log n",  "n",     true],
  ["Timsort",        null,            "n",       "n log n",  "n log n",  "n",     true],
  ["Heap sort",      "heap",          "n log n", "n log n",  "n log n",  "1",     false],
  ["Bubble sort",    null,            "n",       "n²",       "n²",       "1",     true],
  ["Insertion sort", null,            "n",       "n²",       "n²",       "1",     true],
  ["Selection sort", null,            "n²",      "n²",       "n²",       "1",     false],
  ["Tree sort",      "binary-search-tree", "n log n", "n log n", "n²",   "n",     true],
  ["Shell sort",     null,            "n log n", "n log² n", "n log² n", "1",     false],
  ["Bucket sort",    null,            "n + k",   "n + k",    "n²",       "n + k", true],
  ["Radix sort",     null,            "nk",      "nk",       "nk",       "n + k", true],
  ["Counting sort",  "counting-sort", "n + k",   "n + k",    "n + k",    "n + k", true],
];

export type SortingTableLabels = {
  title: string; algorithm: string; time: string; space: string;
  best: string; average: string; worst: string; stable: string; yes: string; no: string; note: string;
};

function Cell({ value }: { value: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-xs ${STYLE[RATING[value] ?? "fair"]}`}>
      O({value})
    </span>
  );
}

export default function SortingTable({ labels, current }: { labels: SortingTableLabels; current?: string }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{labels.title}</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900 text-left text-zinc-400">
            <tr>
              <th rowSpan={2} className="px-3 py-2 font-medium">{labels.algorithm}</th>
              <th colSpan={3} className="border-l border-zinc-800 px-3 pt-2 font-medium">{labels.time}</th>
              <th className="border-l border-zinc-800 px-3 pt-2 font-medium">{labels.space}</th>
              <th rowSpan={2} className="border-l border-zinc-800 px-3 py-2 font-medium">{labels.stable}</th>
            </tr>
            <tr className="text-xs">
              <th className="border-l border-zinc-800 px-3 pb-2 font-normal">{labels.best}</th>
              <th className="px-3 pb-2 font-normal">{labels.average}</th>
              <th className="px-3 pb-2 font-normal">{labels.worst}</th>
              <th className="border-l border-zinc-800 px-3 pb-2 font-normal">{labels.worst}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([name, slug, best, avg, worst, space, stable]) => (
              <tr key={name} className={`border-t border-zinc-800 ${slug && slug === current ? "bg-rose-950/30" : ""}`}>
                <td className="whitespace-nowrap px-3 py-2">
                  {slug && slug !== current ? (
                    <Link href={`/learn/${slug}`} className="text-rose-300 hover:underline">{name}</Link>
                  ) : (
                    <span className="text-zinc-200">{name}</span>
                  )}
                </td>
                <td className="border-l border-zinc-800 px-3 py-2"><Cell value={best} /></td>
                <td className="px-3 py-2"><Cell value={avg} /></td>
                <td className="px-3 py-2"><Cell value={worst} /></td>
                <td className="border-l border-zinc-800 px-3 py-2"><Cell value={space} /></td>
                <td className={`border-l border-zinc-800 px-3 py-2 ${stable ? "text-emerald-400" : "text-zinc-500"}`}>
                  {stable ? labels.yes : labels.no}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">{labels.note}</p>
    </section>
  );
}
