// In-editor AI mentor. The editor calls this when the learner pauses, asks something, asks for a hint
// or finishes a run; the model answers with one JSON object (next step, validations, annotations, words
// to speak). The API key stays on the server. Without one, a clearly labelled development mock answers.
import { createClient } from "@/lib/supabase/server";
import { aiConfig, streamChat } from "@/lib/interview";
import { mentorSystemPrompt, mentorUserMessage } from "@/lib/mentor/prompt";
import { parseMentorReply } from "@/lib/mentor/parse";
import { parseMentorRequest } from "@/lib/mentor/request";
import { mentorMock } from "@/lib/mentor/mock";
import type { MentorReply } from "@/lib/mentor/types";

export const runtime = "nodejs";
export const maxDuration = 60;

// Mentor calls are small and frequent (one per pause), so they get their own, larger daily allowance,
// counted separately (use_mentor_call) so they never use up the AI Tutor / Interviewer messages.
const DAILY_LIMIT = Number(process.env.AI_MENTOR_DAILY_LIMIT ?? 300);

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail(401, "sign_in");

  let body: unknown;
  try { body = await req.json(); } catch { return fail(400, "bad_request"); }
  const request = parseMentorRequest(body);
  if (!request) return fail(400, "bad_request");

  const quiet: MentorReply = {
    version: request.version, say: "", verdict: "waiting", step: null, completed: [], annotations: [], phase: request.phase, breakdown: null, mock: false,
  };
  // Independent mode never volunteers anything, so do not spend a model call on it
  const asked = request.trigger === "ask" || request.trigger === "hint" || request.trigger === "breakdown";
  if (request.mode === "independent" && !asked) return Response.json(quiet);

  const useMock = process.env.MENTOR_MOCK === "1" || !aiConfig().apiKey;
  if (useMock) return Response.json(mentorMock(request));

  const { data: problem } = await supabase
    .from("problems").select("title, difficulty, description").eq("id", request.problemId).single();
  if (!problem) return fail(404, "not_found");

  let { data: allowed, error: usageError } = await supabase.rpc("use_mentor_call", { daily_limit: DAILY_LIMIT });
  // Until the mentor_sessions migration is applied, count against the shared AI allowance instead
  if (usageError?.code === "PGRST202") {
    ({ data: allowed, error: usageError } = await supabase.rpc("use_ai_message", { daily_limit: DAILY_LIMIT }));
  }
  if (usageError) return fail(500, "usage_check_failed");
  if (!allowed) return fail(429, "daily_limit");

  const system = mentorSystemPrompt({ title: problem.title, difficulty: problem.difficulty, description: problem.description, req: request });
  try {
    const stream = await streamChat(
      [{ role: "system", content: system }, { role: "user", content: mentorUserMessage(request) }],
      // A full breakdown (idea, plan, worked example) needs more room than a single step
      req.signal, user.id, request.trigger === "breakdown" ? 1800 : 900,
    );
    const raw = await new Response(stream).text();
    return Response.json(parseMentorReply(raw, { version: request.version, lineCount: request.code.split("\n").length, phase: request.phase }));
  } catch (e) {
    if (req.signal.aborted) return fail(499, "cancelled");
    console.error("mentor: model call failed", e);
    return fail(502, "model_error");
  }
}
