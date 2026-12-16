import type { Dict } from "@/lib/i18n/dictionaries";

export type ProfileStats = {
  views: number; views_week: number;
  solutions: number; solutions_week: number;
  discuss: number; discuss_week: number;
  reputation: number; reputation_week: number;
  max_streak: number; years: number[];
};

const ICONS = {
  views: <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
  solutions: <path d="M9 12.5l2 2 4-4.5M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />,
  discuss: <path d="M7 18l-3 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7Zm1-9h8M8 13h5" />,
  reputation: <path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1-4.5-4.2 6.1-.8L12 3Z" />,
};
const TINT = { views: "text-sky-400 bg-sky-500/10", solutions: "text-emerald-400 bg-emerald-500/10", discuss: "text-fuchsia-400 bg-fuchsia-500/10", reputation: "text-amber-400 bg-amber-500/10" };

// Left-column panel on the profile page: profile views, shared solutions, discussions and
// reputation, each with how much it grew in the last 7 days.
export default function CommunityStats({ stats, t }: { stats: ProfileStats; t: Dict }) {
  const p = t.profile;
  const rows = [
    { key: "views", label: p.views, n: stats.views, week: stats.views_week, help: p.statsHelp.views },
    { key: "solutions", label: p.solutionsStat, n: stats.solutions, week: stats.solutions_week, help: p.statsHelp.solutions },
    { key: "discuss", label: p.discussStat, n: stats.discuss, week: stats.discuss_week, help: p.statsHelp.discuss },
    { key: "reputation", label: p.reputation, n: stats.reputation, week: stats.reputation_week, help: p.statsHelp.reputation },
  ] as const;
  return (
    <div className="mt-5 border-t border-zinc-800 pt-5">
      <h2 className="text-sm font-semibold">{p.community}</h2>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3" title={r.help}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TINT[r.key]}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                {ICONS[r.key]}
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-zinc-300">{r.label}</span>
                <span className="font-semibold tabular-nums">{r.n}</span>
              </span>
              <span className={`block text-xs ${r.week ? "text-emerald-400" : "text-zinc-600"}`}>{p.lastWeek(r.week)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
