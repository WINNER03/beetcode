import { createClient } from "@/lib/supabase/server";
import type { ProblemRow } from "@/components/PracticeBoard";

// Everything the home page and the practice page need: the problems with the signed-in
// user's status and the acceptance rate, plus the problem they opened last.
export async function loadProblems() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: problems } = await supabase
    .from("problems")
    .select("id, slug, title, difficulty, tags, order_index")
    .order("order_index");

  const { data: progress } = user
    ? await supabase
        .from("user_progress")
        .select("problem_id, status, last_opened_at")
        .order("last_opened_at", { ascending: false })
    : { data: [] };

  // Acceptance rate across everyone's submissions (aggregated server-side, no individual rows exposed)
  const { data: stats } = await supabase.rpc("problem_stats");
  const rateById = new Map(((stats ?? []) as { problem_id: number; submissions: number; accepted: number }[])
    .map((s) => [s.problem_id, s.submissions ? (100 * s.accepted) / s.submissions : null]));

  const statusById = new Map((progress ?? []).map((p) => [p.problem_id, p.status as string]));
  const rows: ProblemRow[] = (problems ?? []).map((p) => ({
    ...p, status: statusById.get(p.id) ?? null, acceptance: rateById.get(p.id) ?? null,
  }));
  const last = progress?.[0];
  const lastProblem = (last && rows.find((p) => p.id === last.problem_id)) || null;

  return { supabase, user, rows, lastProblem };
}
