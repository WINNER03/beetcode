// Public profile: the learner's linked LeetCode stats (public data, read on the server and cached).
// Beetcode's own look: no LeetCode logo or colours, just the facts and a link to the profile.
import Link from "next/link";
import { getLeetCode } from "@/lib/leetcode/fetch";
import { timeAgo } from "@/lib/community";
import type { Dict } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

const diffText = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" } as const;
const diffBar = { easy: "bg-emerald-500", medium: "bg-amber-500", hard: "bg-red-500" } as const;

export default async function LeetCodeCard({ username, beetSlugs, t, locale }: {
  username: string; beetSlugs: Set<string>; t: Dict; locale: Locale;
}) {
  const lc = t.profile.lc;
  const res = await getLeetCode(username);
  const profileUrl = `https://leetcode.com/u/${encodeURIComponent(username)}/`;

  const header = (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-semibold">{lc.title}</h2>
      <a href={profileUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-sm text-rose-400 hover:underline">
        {lc.linked(username)} ↗
      </a>
    </div>
  );

  if (!res.ok) {
    return (
      <section className="beet-rise-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        {header}
        <p className="mt-3 text-sm text-zinc-400">{res.reason === "not_found" ? lc.notFound(username) : lc.unavailable}</p>
      </section>
    );
  }

  const s = res.stats;
  const nf = new Intl.NumberFormat(locale);
  return (
    <section className="beet-rise-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      {header}
      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">{lc.solved}</p>
          <p className="mt-1 text-3xl font-bold">
            {nf.format(s.solved.all)}<span className="text-base font-normal text-zinc-500"> / {nf.format(s.totals.all)}</span>
          </p>
          <div className="mt-3 space-y-2.5">
            {(["easy", "medium", "hard"] as const).map((d) => (
              <div key={d}>
                <div className="flex justify-between text-sm">
                  <span className={diffText[d]}>{t.difficulty[d]}</span>
                  <span className="font-mono text-zinc-400">{s.solved[d]}<span className="text-zinc-600">/{s.totals[d]}</span></span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div className={`h-full rounded-full ${diffBar[d]}`} style={{ width: `${s.totals[d] ? Math.min(100, (s.solved[d] / s.totals[d]) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-4 text-sm">
            <div><dt className="text-xs text-zinc-500">{lc.globalRank}</dt><dd className="font-semibold">{s.ranking ? `#${nf.format(s.ranking)}` : "–"}</dd></div>
            <div><dt className="text-xs text-zinc-500">{lc.streak}</dt><dd className="font-semibold">🔥 {s.streak}</dd></div>
            <div><dt className="text-xs text-zinc-500">{lc.activeDays}</dt><dd className="font-semibold">{s.activeThisYear}</dd></div>
            {s.contest && (
              <div>
                <dt className="text-xs text-zinc-500">{lc.contest}</dt>
                <dd className="font-semibold">
                  {nf.format(s.contest.rating)}{" "}
                  <span className="text-xs font-normal text-zinc-500">
                    {lc.contestsAttended(s.contest.attended)}{s.contest.topPercentage != null ? ` · ${lc.top(s.contest.topPercentage)}` : ""}
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-zinc-500">{lc.recent}</p>
          {s.recent.length ? (
            <ul className="mt-2 divide-y divide-zinc-800">
              {s.recent.slice(0, 10).map((r) => (
                <li key={r.slug} className="flex items-center justify-between gap-3 py-2 text-sm">
                  {beetSlugs.has(r.slug) ? (
                    <Link href={`/problems/${r.slug}`} className="min-w-0 truncate hover:text-rose-400" title={lc.onBeetcode}>
                      {r.title} <span className="ml-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">{lc.onBeetcode}</span>
                    </Link>
                  ) : (
                    <a href={`https://leetcode.com/problems/${r.slug}/`} target="_blank" rel="noopener noreferrer nofollow"
                      className="min-w-0 truncate text-zinc-300 hover:text-rose-400" title={lc.openOn}>
                      {r.title}
                    </a>
                  )}
                  <span className="shrink-0 text-xs text-zinc-500">{timeAgo(r.at, locale)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-zinc-500">–</p>}
        </div>
      </div>
      <p className="mt-4 text-xs text-zinc-600">{lc.updated}</p>
    </section>
  );
}
