// Checks and trims what the browser sends to /api/mentor. Everything is untrusted, so every field gets
// a type check and a size cap before it reaches the prompt.
import type { MentorMode, MentorPhase, MentorRequest, MentorTrigger, Severity } from "./types";

const MODES: MentorMode[] = ["guided", "walkthrough", "interview", "debug", "independent"];
const TRIGGERS: MentorTrigger[] = ["start", "pause", "ask", "hint", "tests", "check", "breakdown"];
const PHASES: MentorPhase[] = ["plan", "coding", "testing", "edge_cases", "complexity", "optimize", "submit", "done"];
const LANGS = ["python", "javascript", "java", "cpp"];

export const MENTOR_LIMITS = { code: 20000, question: 1000, history: 12, turn: 600, steps: 20, plan: 10, diagnostics: 15, tests: 2500, changes: 2500, selection: 1500 };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);

export function parseMentorRequest(body: unknown): MentorRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const problemId = n(b.problemId);
  const version = n(b.version);
  if (problemId === null || version === null) return null;
  if (!MODES.includes(b.mode as MentorMode) || !TRIGGERS.includes(b.trigger as MentorTrigger)) return null;
  if (!LANGS.includes(b.language as string)) return null;
  if (typeof b.code !== "string" || b.code.length > MENTOR_LIMITS.code) return null;

  const cursor = b.cursor && typeof b.cursor === "object" ? b.cursor as Record<string, unknown> : null;
  const line = cursor ? n(cursor.line) : null;
  const column = cursor ? n(cursor.column) : null;

  const steps = Array.isArray(b.steps)
    ? b.steps.slice(0, MENTOR_LIMITS.steps).flatMap((x) => {
      if (!x || typeof x !== "object") return [];
      const st = x as Record<string, unknown>;
      const k = n(st.n);
      const instruction = s(st.instruction, 400);
      if (k === null || !instruction) return [];
      return [{ n: k, instruction, line: n(st.line) ?? 1, done: st.done === true }];
    })
    : [];

  const plan = Array.isArray(b.plan)
    ? b.plan.slice(0, MENTOR_LIMITS.plan).flatMap((x) => (typeof x === "string" && x.trim() ? [x.trim().slice(0, 300)] : []))
    : [];

  const history = Array.isArray(b.history)
    ? b.history.slice(-MENTOR_LIMITS.history).flatMap((x) => {
      if (!x || typeof x !== "object") return [];
      const h = x as Record<string, unknown>;
      if ((h.role !== "mentor" && h.role !== "student") || typeof h.text !== "string" || !h.text.trim()) return [];
      return [{ role: h.role as "mentor" | "student", text: h.text.slice(0, MENTOR_LIMITS.turn) }];
    })
    : [];

  const diagnostics = Array.isArray(b.diagnostics)
    ? b.diagnostics.slice(0, MENTOR_LIMITS.diagnostics).flatMap((x) => {
      if (!x || typeof x !== "object") return [];
      const d = x as Record<string, unknown>;
      const l = n(d.line);
      const message = s(d.message, 300);
      if (l === null || !message) return [];
      const severity: Severity = d.severity === "error" || d.severity === "info" ? d.severity : "warning";
      return [{ line: l, severity, message }];
    })
    : [];

  return {
    problemId,
    version,
    language: b.language as string,
    mode: b.mode as MentorMode,
    trigger: b.trigger as MentorTrigger,
    code: b.code,
    cursor: line !== null && column !== null ? { line, column } : null,
    selection: s(b.selection, MENTOR_LIMITS.selection),
    recentChanges: s(b.recentChanges, MENTOR_LIMITS.changes),
    diagnostics,
    tests: typeof b.tests === "string" ? b.tests.slice(0, MENTOR_LIMITS.tests) : null,
    question: s(b.question, MENTOR_LIMITS.question).trim(),
    phase: PHASES.includes(b.phase as MentorPhase) ? (b.phase as MentorPhase) : "plan",
    steps,
    plan,
    history,
    hintsUsed: Math.max(0, Math.min(99, n(b.hintsUsed) ?? 0)),
    locale: b.locale === "fr" ? "fr" : "en",
  };
}
