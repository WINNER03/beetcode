// Daily challenge: one problem a day for everyone, changing at 00:00 UTC (see the
// daily_challenge() function in supabase/migrations/20261211000000_daily_challenge.sql).
import type { SupabaseClient } from "@supabase/supabase-js";

export type DailyProblem = { id: number; slug: string; title: string; difficulty: "easy" | "medium" | "hard" };
export type DailyMe = { solved_today: boolean; streak: number; best_streak: number; total: number; days: string[] };
export type Daily = { day: string; ends_at: string; problem: DailyProblem | null; me: DailyMe | null };

/** Today's challenge and, when signed in, the caller's streaks. Null if the database is unreachable. */
export async function getDaily(supabase: SupabaseClient): Promise<Daily | null> {
  const { data, error } = await supabase.rpc("daily_challenge");
  if (error || !data) return null;
  return data as Daily;
}
