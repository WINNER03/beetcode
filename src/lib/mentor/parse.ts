// Turns the model's answer into a safe MentorReply. The model is asked for one JSON object, but it may
// wrap it in a code fence, add prose, or invent line numbers, so everything is checked and clamped here.
import type { Annotation, Breakdown, MentorPhase, MentorReply, Severity } from "./types";

const PHASES: MentorPhase[] = ["plan", "coding", "testing", "edge_cases", "complexity", "optimize", "submit", "done"];
const VERDICTS: MentorReply["verdict"][] = ["waiting", "correct", "incorrect", "complete"];
const SEVERITIES: Severity[] = ["error", "warning", "info"];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : NaN);

// The first balanced {...} in the text, ignoring braces inside JSON strings
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

// Plain words only: a breakdown is read before coding and must not hand over the code itself
const noCode = (t: string) => t.replace(/```[\s\S]*?```/g, " ").replace(/\s+/g, " ").trim();
const words = (v: unknown, max: number) => noCode(str(v, max * 2)).slice(0, max);

export function parseBreakdown(v: unknown): Breakdown | null {
  if (!v || typeof v !== "object") return null;
  const b = v as Record<string, unknown>;
  const list = (x: unknown, n: number, max: number) =>
    Array.isArray(x) ? x.map((i) => words(i, max)).filter(Boolean).slice(0, n) : [];
  const idea = words(b.idea, 600);
  const steps = list(b.steps, 8, 300);
  if (!idea || !steps.length) return null;
  return { idea, steps, example: words(b.example, 900), complexity: words(b.complexity, 300), pitfalls: list(b.pitfalls, 4, 200) };
}

export function parseMentorReply(raw: string, ctx: { version: number; lineCount: number; phase: MentorPhase; mock?: boolean }): MentorReply {
  const lines = Math.max(1, ctx.lineCount);
  const clampLine = (v: unknown) => {
    const n = int(v);
    return Number.isNaN(n) ? NaN : Math.min(lines, Math.max(1, n));
  };
  const data = extractJson(raw) as Record<string, unknown> | null;

  // Not JSON at all: keep the words, so the learner still gets an answer
  if (!data || typeof data !== "object") {
    const say = raw.replace(/```[\s\S]*?```/g, " ").replace(/\s+/g, " ").trim().slice(0, 600);
    return { version: ctx.version, say, verdict: "waiting", step: null, completed: [], annotations: [], phase: ctx.phase, breakdown: null, mock: !!ctx.mock };
  }

  let step: MentorReply["step"] = null;
  const s = data.step as Record<string, unknown> | null | undefined;
  if (s && typeof s === "object") {
    const instruction = str(s.instruction, 400);
    const n = int(s.n);
    const line = clampLine(s.line);
    if (instruction && !Number.isNaN(n) && n > 0) {
      // Line by line mode: the code of one step, a few lines at most, never a whole solution
      const code = typeof s.code === "string" ? s.code.replace(/\r/g, "").replace(/^```\w*\n?|\n?```$/g, "").replace(/\s+$/, "") : "";
      const short = code.split("\n").length <= 4 && code.length <= 400;
      step = {
        n: Math.min(n, 99), instruction, line: Number.isNaN(line) ? 1 : line, ghost: str(s.ghost, 80).split("\n")[0],
        code: short ? code : "", explain: str(s.explain, 600),
      };
    }
  }

  const completed = Array.isArray(data.completed)
    ? Array.from(new Set(data.completed.map(int).filter((n) => !Number.isNaN(n) && n > 0 && n < 100))).slice(0, 20)
    : [];

  const annotations: Annotation[] = [];
  if (Array.isArray(data.annotations)) {
    for (const a of data.annotations.slice(0, 6)) {
      if (!a || typeof a !== "object") continue;
      const line = clampLine(a.line);
      const message = str(a.message, 400);
      if (Number.isNaN(line) || !message) continue;
      const severity = SEVERITIES.includes(a.severity) ? (a.severity as Severity) : "warning";
      let fix: Annotation["fix"];
      if (a.fix && typeof a.fix === "object" && typeof a.fix.code === "string") {
        const from = clampLine(a.fix.line ?? line);
        const to = clampLine(a.fix.endLine ?? a.fix.line ?? line);
        // Fixes are small corrections to existing lines, never a whole solution
        if (!Number.isNaN(from) && !Number.isNaN(to) && to >= from && to - from < 6 && a.fix.code.length <= 600) {
          fix = { line: from, endLine: to, code: a.fix.code.replace(/\r/g, "") };
        }
      }
      annotations.push({ line, severity, message, source: "ai", ...(fix ? { fix } : {}) });
    }
  }

  return {
    version: ctx.version,
    say: str(data.say, 700),
    verdict: VERDICTS.includes(data.verdict as MentorReply["verdict"]) ? (data.verdict as MentorReply["verdict"]) : "waiting",
    step,
    completed,
    annotations,
    phase: PHASES.includes(data.phase as MentorPhase) ? (data.phase as MentorPhase) : ctx.phase,
    breakdown: parseBreakdown(data.breakdown),
    mock: !!ctx.mock,
  };
}
