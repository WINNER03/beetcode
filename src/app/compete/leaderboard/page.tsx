import Link from "next/link";
import Avatar from "@/components/Avatar";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t.compete.leaderboard.title} · Beetcode` };
}

type Row = { rank: number; is_me: boolean | null; name: string; username: string | null; avatar: string | null; solved: number; easy: number; medium: number; hard: number; points: number };
const MEDAL = ["text-amber-300", "text-zinc-300", "text-orange-400"];

export default async function Leaderboard({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const { period: param } = await searchParams;
  const period = param === "week" ? "week" : "all";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { t } = await getI18n();
  const l = t.compete.leaderboard;

  const [{ data, error }, { data: optout }] = await Promise.all([
    supabase.rpc("leaderboard", { period, max_rows: 100 }),
    user ? supabase.from("leaderboard_optout").select("user_id").maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const rows = (data ?? []) as Row[];
  const me = rows.find((r) => r.is_me);
  const top = rows.filter((r) => r.rank <= 100);

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/compete" className="text-sm text-zinc-500 hover:text-zinc-300">← {t.compete.back}</Link>
      <h1 className="mt-3 text-3xl font-bold">{l.title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-zinc-400">{l.pointsNote}</p>

      <nav className="mt-6 flex gap-2 text-sm">
        {(["week", "all"] as const).map((p) => (
          <Link
            key={p} href={p === "all" ? "/compete/leaderboard" : "/compete/leaderboard?period=week"}
            className={`rounded-full border px-3 py-1 ${period === p ? "border-rose-500 bg-rose-500/10 text-rose-300" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"}`}
          >
            {l[p]}
          </Link>
        ))}
      </nav>

      {me && me.rank > 100 && (
        <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm">
          {l.you}: #{me.rank} · {me.points} {l.points.toLowerCase()}
        </p>
      )}
      {optout && <p className="mt-4 text-sm text-zinc-500">{l.hidden}</p>}
      {error && <p className="mt-4 text-sm text-red-400">{t.compete.error}</p>}

      {!error && top.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-zinc-800 px-4 py-10 text-center text-sm text-zinc-500">{l.empty}</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="w-16 px-4 py-2.5 font-medium">{l.rank}</th>
                <th className="px-4 py-2.5 font-medium">{l.user}</th>
                <th className="px-4 py-2.5 text-right font-medium">{l.solved}</th>
                <th className="hidden px-4 py-2.5 text-right font-medium sm:table-cell">
                  <span className="text-emerald-400">{t.difficulty.easy[0]}</span> / <span className="text-amber-400">{t.difficulty.medium[0]}</span> / <span className="text-red-400">{t.difficulty.hard[0]}</span>
                </th>
                <th className="px-4 py-2.5 text-right font-medium">{l.points}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {top.map((r, i) => (
                <tr key={`${r.rank}-${i}`} className={r.is_me ? "bg-rose-500/10" : ""}>
                  <td className={`px-4 py-2.5 font-mono font-semibold ${MEDAL[r.rank - 1] ?? "text-zinc-500"}`}>{r.rank}</td>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <Avatar src={r.avatar} initial={r.name.trim()[0]?.toUpperCase() ?? "?"} size={26} />
                      {r.username
                        ? <Link href={`/u/${r.username}`} className="truncate font-medium hover:text-rose-400 hover:underline">{r.name}</Link>
                        : <span className="truncate font-medium">{r.name}</span>}
                      {r.is_me && <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase">{l.you}</span>}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.solved}</td>
                  <td className="hidden px-4 py-2.5 text-right font-mono text-zinc-400 sm:table-cell">{r.easy} / {r.medium} / {r.hard}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-rose-300">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {user && !optout && <p className="mt-4 text-xs text-zinc-500"><Link href="/settings" className="hover:text-zinc-300">{l.hide}</Link></p>}
    </main>
  );
}
