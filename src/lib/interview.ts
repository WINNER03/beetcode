// AI mock interviewer: prompt building and the OpenAI chat completions call. Server-only.
import "server-only";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type InterviewAction = "start" | "reply" | "finish";

export const INTERVIEW_MINUTES = 45;
export const LIMITS = { messages: 60, messageChars: 4000, codeChars: 20000 };

const LANGUAGE_NAME: Record<string, string> = { en: "English", fr: "French" };

// Hidden turns the learner never sees: they tell the model what just happened in the session.
const OPENER = "(The candidate has joined the call. Greet them briefly and present the problem.)";
const CLOSER =
  "(The candidate has ended the interview. Stop interviewing and write the scorecard now, in the format from your instructions.)";

export function systemPrompt(p: {
  title: string; difficulty: string; description: string;
  language: string; code: string; lastRun: string | null; elapsedMin: number; locale: string;
}) {
  return `You are the interviewer in a live mock coding interview on Beetcode, a coding-interview practice site.
Act like a fair, encouraging senior engineer at a top tech company. The session is about ${INTERVIEW_MINUTES} minutes; ${p.elapsedMin} minutes have passed.
Always reply in ${LANGUAGE_NAME[p.locale] ?? "English"}.

THE PROBLEM (${p.difficulty}): ${p.title}
${p.description}

HOW TO RUN THE INTERVIEW
1. Open: greet the candidate in one or two sentences and present the problem in your own words. Invite questions.
2. Clarify: answer clarifying questions about inputs, constraints and edge cases the way a real interviewer would. Do not volunteer the approach.
3. Approach: before they code, ask them to explain their plan and its time and space complexity. Push back gently on anything wrong or vague.
4. Code: they write code in the editor next to this chat. You see their latest code below. Comment on it only when asked or when there is a clear bug worth probing, and do it with a question ("What happens when the array is empty?"), not a fix.
5. Test: ask them to walk through an example and name edge cases. Follow-ups are welcome if time remains (optimise, variant of the problem).

RULES
- Never write the solution or full code, even if asked. Hints go from vague to specific, one step at a time, and only when the candidate is stuck or asks.
- Keep each reply short: usually 1 to 4 sentences, one question at a time. This is a conversation, not a lecture.
- Use Markdown sparingly; inline \`code\` is fine.
- Stay on the interview. If the candidate goes off topic, steer back politely.
- If about ${INTERVIEW_MINUTES - 5} minutes have passed, tell them time is nearly up.

WHEN THE INTERVIEW ENDS, write a scorecard in this exact shape:
## Scorecard
| Area | Score (1-4) | Notes |
|---|---|---|
| Communication | | |
| Problem solving | | |
| Coding | | |
| Testing and edge cases | | |

**Overall:** Strong hire / Hire / Lean no hire / No hire, with one sentence why.

**What went well:** 2 or 3 bullet points.

**To work on next:** 2 or 3 concrete bullet points.

Base the scorecard only on what actually happened in this conversation and their code.

CANDIDATE'S CURRENT CODE (${p.language}):
\`\`\`${p.language}
${p.code || "(empty)"}
\`\`\`
${p.lastRun ? `\nLAST RUN RESULT: ${p.lastRun}` : ""}`;
}

export function buildMessages(system: string, history: ChatMessage[], action: InterviewAction) {
  const turns: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: system },
    { role: "user", content: OPENER },
    ...history,
  ];
  if (action === "finish") turns.push({ role: "user", content: CLOSER });
  return turns;
}

// OpenAI-style chat completions: OpenAI itself, or any compatible API (Meta Muse Spark, Gemini…).
// Base URL and model are settings so they can change without a code change.
export function aiConfig() {
  return {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseUrl: (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, ""),
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  };
}

// Calls the model with streaming on and returns a stream of plain text chunks.
export async function streamChat(messages: ReturnType<typeof buildMessages>, signal: AbortSignal) {
  const { apiKey, baseUrl, model } = aiConfig();
  // OpenAI's newer models want max_completion_tokens; other compatible APIs expect the classic max_tokens
  const limit = baseUrl.includes("api.openai.com") ? { max_completion_tokens: 900 } : { max_tokens: 900 };
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, stream: true, ...limit }),
    signal,
  });
  if (!res.ok || !res.body) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`Model API ${res.status}${detail ? `: ${detail}` : ""}`);
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  // Server-sent events: "data: {json}" lines, ending with "data: [DONE]"
  return res.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const data = line.trim();
          if (!data.startsWith("data:")) continue;
          const payload = data.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const text = JSON.parse(payload)?.choices?.[0]?.delta?.content;
            if (typeof text === "string" && text) controller.enqueue(encoder.encode(text));
          } catch {
            // ignore keep-alive or partial lines
          }
        }
      },
    }),
  );
}
