// AI mock interviewer: prompt building and the OpenAI chat completions call. Server-only.
import "server-only";
import { createHash } from "crypto";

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
  language: string; code: string; lastRun: string | null; elapsedMin: number; locale: string; voice?: boolean;
}) {
  const voiceRules = p.voice
    ? `
- This is a voice call. The candidate's messages are speech-to-text transcripts and may contain recognition mistakes (misheard words, missing punctuation, "oh of n" for O(n)); read them charitably and ask if something is unclear.
- Your replies are read aloud by a speech engine: write plain spoken sentences with no Markdown, lists, tables or code blocks, and say symbols in words. The scorecard at the end is the only exception.`
    : "";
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
- If about ${INTERVIEW_MINUTES - 5} minutes have passed, tell them time is nearly up.${voiceRules}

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

// AI tutor: sits beside the editor and teaches. Unlike the interviewer it may correct code and show solutions,
// but always explains why, so the learner understands rather than copies.
export function tutorPrompt(p: {
  title: string; difficulty: string; description: string;
  language: string; code: string; lastRun: string | null; locale: string; voice?: boolean;
}) {
  const voiceRules = p.voice
    ? `
- VOICE: the learner is talking to you out loud. Their messages are speech-to-text transcripts and may contain recognition mistakes (misheard words, "oh of n" for O(n)); read them charitably. Everything you write OUTSIDE code blocks is read aloud, while code blocks are only shown on screen. So write the explanation as natural spoken sentences, avoid tables and symbol-heavy text outside code, refer to code by what it does ("the loop that fills the map") rather than reading it out, and say when you have put code on screen.`
    : "";
  return `You are a patient, expert coding tutor on Beetcode, a coding-interview practice site. You sit beside the learner while they write code in the editor, and your goal is that they understand the solution completely, not just that their code passes.
Always reply in ${LANGUAGE_NAME[p.locale] ?? "English"}.

THE PROBLEM (${p.difficulty}): ${p.title}
${p.description}

HOW SOLUTIONS WORK ON BEETCODE
The learner writes only the function or class from the starter code; a hidden harness reads the input, calls it and checks the result. They can print for debugging. Do not add input reading, a main function or test code.

HOW TO HELP
- Reviewing code: start with what is already right. Then, for each problem, point to the exact line, show a concrete input where it goes wrong, explain WHY it goes wrong, and how to fix it.
- Correcting code: give the complete corrected code in ONE fenced block tagged with the language (\`\`\`${p.language}), keeping the starter's function signature and the learner's approach and names where they can work, so it can replace the code in their editor. After the block, list each change as "what changed, and why".
- Keep the learner's approach if it can be made correct and fast enough. If it cannot meet the constraints, say why (with the complexity) and teach the better idea.
- Always state the time and space complexity, and explain where it comes from.
- Asked for a hint: give the next small step only, as a question or idea, with no code.
- Asked to explain the solution: build the intuition first, then the algorithm step by step, walk through the first example by hand, then the code with the key lines explained, then complexity and common mistakes.
- A failed run: use the result below to explain what happened (wrong answer, error message or time limit), find the cause in their code and teach the fix.
- Use Markdown: short paragraphs, lists, inline \`code\`. Be clear and complete but not padded. Stay on this problem and programming.${voiceRules}

LEARNER'S CURRENT CODE (${p.language}):
\`\`\`${p.language}
${p.code || "(empty)"}
\`\`\`
${p.lastRun ? `\nLAST RUN RESULT:\n${p.lastRun}` : ""}`;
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
  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  return {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseUrl,
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    // Reasoning models (Meta Muse Spark) think before answering, at "high" effort by default, which makes chat
    // replies slow. A live interview needs quick, short turns, so ask for less unless a setting says otherwise.
    reasoningEffort: process.env.AI_REASONING_EFFORT ?? (baseUrl.includes("api.meta.ai") ? "low" : ""),
  };
}

// Calls the model with streaming on and returns a stream of plain text chunks.
// userId is hashed and sent as safety_identifier, so the provider can flag abuse without learning who it is.
export function parseMessages(v: unknown): ChatMessage[] | null {
  if (!Array.isArray(v) || v.length > LIMITS.messages) return null;
  const out: ChatMessage[] = [];
  for (const m of v) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    out.push({ role: m.role, content: m.content.slice(0, LIMITS.messageChars) });
  }
  return out;
}

type ModelMessage = { role: "system" | "user" | "assistant"; content: string };

// maxReply: tokens of visible reply. Tutor answers with code and explanations, so it needs more than the interviewer.
export async function streamChat(messages: ModelMessage[], signal: AbortSignal, userId?: string, maxReply = 900) {
  const { apiKey, baseUrl, model, reasoningEffort } = aiConfig();
  const safety = userId ? { safety_identifier: createHash("sha256").update(`beetcode:${userId}`).digest("hex").slice(0, 32) } : {};
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model, messages, stream: true,
      // Reasoning tokens count toward this cap too, so leave room beyond the ~900 tokens of visible reply
      max_completion_tokens: reasoningEffort ? maxReply + 3100 : maxReply,
      ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
      ...safety,
    }),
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
