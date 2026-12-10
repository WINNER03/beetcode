"use client";

// Shown above a problem opened from an assessment (?oa=<id>) or a versus match (?vs=<code>).
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { assessmentEnd, clock, type Assessment } from "@/lib/compete";
import { useI18n } from "@/lib/i18n/client";
import { useNow } from "./Assessment";
import { useVersus } from "./Versus";

export default function CompeteBanner({ problemId }: { problemId: number }) {
  const [mode, setMode] = useState<{ oa?: number; vs?: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const oa = q.get("oa"), vs = q.get("vs");
    if (oa && /^\d+$/.test(oa)) setMode({ oa: Number(oa) });
    else if (vs && /^[0-9A-Fa-f]{6}$/.test(vs)) setMode({ vs: vs.toUpperCase() });
  }, []);
  if (mode?.oa) return <AssessmentBanner id={mode.oa} problemId={problemId} />;
  if (mode?.vs) return <VersusBanner code={mode.vs} />;
  return null;
}

const bar = "flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-sm";

function AssessmentBanner({ id, problemId }: { id: number; problemId: number }) {
  const { t } = useI18n();
  const a = t.compete.assessment;
  const [test, setTest] = useState<Assessment | null>(null);
  const now = useNow();
  useEffect(() => {
    createClient().from("assessments").select("id, kind, problem_ids, duration_min, started_at, finished_at").eq("id", id).maybeSingle()
      .then(({ data }) => setTest(data as Assessment | null));
  }, [id]);
  if (!test || !test.problem_ids.includes(problemId)) return null;
  const left = assessmentEnd(test) - now;
  return (
    <div className={bar}>
      <span className="font-medium text-rose-200">{a.banner(test.problem_ids.indexOf(problemId) + 1, test.problem_ids.length)}</span>
      <span className={`font-mono ${left <= 0 ? "text-zinc-400" : left < 5 * 60_000 ? "text-red-300" : "text-zinc-100"}`}>
        {left <= 0 || test.finished_at ? t.compete.timeUp : `${t.compete.timeLeft}: ${clock(left)}`}
      </span>
      <Link href={`/compete/assessment/${id}`} className="ml-auto text-rose-300 hover:text-rose-200">{a.backToAssessment} →</Link>
    </div>
  );
}

function VersusBanner({ code }: { code: string }) {
  const { t } = useI18n();
  const v = t.compete.versus;
  const { state, offset } = useVersus(code);
  const now = useNow() + offset;
  if (!state || state.role === "visitor") return null;
  const them = state.players?.find((p) => !p.is_me);
  const endsAt = state.ends_at ? new Date(state.ends_at).getTime() : 0;
  const result =
    state.status === "finished" ? (state.winner === "me" ? v.youWon : state.winner === "opponent" ? v.youLost : v.draw)
    : state.status === "cancelled" ? v.cancelled : null;
  return (
    <div className={bar}>
      <span className="font-medium text-rose-200">{v.bannerVs(them?.name ?? "…")}</span>
      {result ? (
        <span className={`font-semibold ${state.winner === "me" ? "text-emerald-300" : state.winner === "opponent" ? "text-red-300" : "text-zinc-300"}`}>{result}</span>
      ) : (
        <>
          <span className="font-mono text-zinc-100">{t.compete.timeLeft}: {clock(endsAt - now)}</span>
          {them && (
            <span className="text-zinc-300">
              {them.name}: {v.attempts(them.attempts)}{them.best !== null ? ` · ${v.best(Math.round(them.best * 100))}` : ""}
            </span>
          )}
        </>
      )}
      <Link href={`/compete/versus/${code}`} className="ml-auto text-rose-300 hover:text-rose-200">{v.backToRoom} →</Link>
    </div>
  );
}
