import { createClient } from "@/lib/supabase/server";
import { LIMITS, aiConfig, parseMessages, streamChat, tutorPrompt } from "@/lib/interview";

export const runtime = "nodejs";
export const maxDuration = 60;

// Shares the interviewer's daily message allowance
const DAILY_LIMIT = Number(process.env.AI_DAILY_MESSAGE_LIMIT ?? 60);

const fail = (status: number, error: string) => Response.json({ error }, { status });

type Body = { problemId?: unknown; messages?: unknown; language?: unknown; code?: unknown; lastRun?: unknown; locale?: unknown; voice?: unknown };

export async function POST(req: Request) {
  if (!aiConfig().apiKey) return fail(503, "not_configured");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail(401, "sign_in");

  let body: Body;
  try { body = await req.json(); } catch { return fail(400, "bad_request"); }

  const messages = parseMessages(body.messages);
  if (!messages || !messages.length || messages[messages.length - 1].role !== "user" || typeof body.problemId !== "number") {
    return fail(400, "bad_request");
  }

  const { data: problem } = await supabase
    .from("problems").select("title, difficulty, description").eq("id", body.problemId).single();
  if (!problem) return fail(404, "not_found");

  const { data: allowed, error: usageError } = await supabase.rpc("use_ai_message", { daily_limit: DAILY_LIMIT });
  if (usageError) return fail(500, "usage_check_failed");
  if (!allowed) return fail(429, "daily_limit");

  const system = tutorPrompt({
    title: problem.title,
    difficulty: problem.difficulty,
    description: problem.description,
    language: typeof body.language === "string" ? body.language.slice(0, 20) : "python",
    code: typeof body.code === "string" ? body.code.slice(0, LIMITS.codeChars) : "",
    lastRun: typeof body.lastRun === "string" ? body.lastRun.slice(0, 2000) : null,
    locale: body.locale === "fr" ? "fr" : "en",
    voice: body.voice === true,
  });

  try {
    const stream = await streamChat([{ role: "system", content: system }, ...messages], req.signal, user.id, 2500);
    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("tutor: model call failed", e);
    return fail(502, "model_error");
  }
}
