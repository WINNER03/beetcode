import { createClient } from "@/lib/supabase/server";
import {
  LIMITS, buildMessages, aiConfig, streamChat, systemPrompt,
  type ChatMessage, type InterviewAction,
} from "@/lib/interview";

export const runtime = "nodejs";
export const maxDuration = 60;

const DAILY_LIMIT = Number(process.env.AI_DAILY_MESSAGE_LIMIT ?? 60);

const fail = (status: number, error: string) => Response.json({ error }, { status });

type Body = {
  problemId?: unknown; action?: unknown; messages?: unknown; language?: unknown;
  code?: unknown; lastRun?: unknown; elapsedMin?: unknown; locale?: unknown; voice?: unknown;
};

function parseMessages(v: unknown): ChatMessage[] | null {
  if (!Array.isArray(v) || v.length > LIMITS.messages) return null;
  const out: ChatMessage[] = [];
  for (const m of v) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    out.push({ role: m.role, content: m.content.slice(0, LIMITS.messageChars) });
  }
  return out;
}

export async function POST(req: Request) {
  if (!aiConfig().apiKey) return fail(503, "not_configured");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail(401, "sign_in");

  let body: Body;
  try { body = await req.json(); } catch { return fail(400, "bad_request"); }

  const action = body.action as InterviewAction;
  const messages = parseMessages(body.messages);
  if (!["start", "reply", "finish"].includes(action) || !messages || typeof body.problemId !== "number") {
    return fail(400, "bad_request");
  }
  if (action === "reply" && messages[messages.length - 1]?.role !== "user") return fail(400, "bad_request");

  const { data: problem } = await supabase
    .from("problems").select("title, difficulty, description").eq("id", body.problemId).single();
  if (!problem) return fail(404, "not_found");

  const { data: allowed, error: usageError } = await supabase.rpc("use_ai_message", { daily_limit: DAILY_LIMIT });
  if (usageError) return fail(500, "usage_check_failed");
  if (!allowed) return fail(429, "daily_limit");

  const system = systemPrompt({
    title: problem.title,
    difficulty: problem.difficulty,
    description: problem.description,
    language: typeof body.language === "string" ? body.language.slice(0, 20) : "python",
    code: typeof body.code === "string" ? body.code.slice(0, LIMITS.codeChars) : "",
    lastRun: typeof body.lastRun === "string" ? body.lastRun.slice(0, 500) : null,
    elapsedMin: Math.max(0, Math.min(600, Math.round(Number(body.elapsedMin) || 0))),
    locale: body.locale === "fr" ? "fr" : "en",
    voice: body.voice === true,
  });

  try {
    const stream = await streamChat(buildMessages(system, messages, action), req.signal, user.id);
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("interview: model call failed", e);
    return fail(502, "model_error");
  }
}
