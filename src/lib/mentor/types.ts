// Shared shapes for the in-editor AI mentor: what the editor sends, and what the mentor answers.
// Kept free of runtime imports so the pure mentor modules can be unit-tested with plain Node.

// walkthrough ("Line by line"): the mentor shows each line of code and explains it before the next one
export type MentorMode = "guided" | "walkthrough" | "interview" | "debug" | "independent";
export const MENTOR_MODES: MentorMode[] = ["guided", "walkthrough", "interview", "debug", "independent"];
// Modes that teach in steps, starting with a breakdown of the solution
export const STEP_MODES: MentorMode[] = ["guided", "walkthrough"];

// Where the learner is in the whole exercise. Coding first, then the LeetCode-style wrap-up.
export type MentorPhase = "plan" | "coding" | "testing" | "edge_cases" | "complexity" | "optimize" | "submit" | "done";
export const MENTOR_PHASES: MentorPhase[] = ["plan", "coding", "testing", "edge_cases", "complexity", "optimize", "submit", "done"];

// Why the editor is asking: start a session, the learner paused after typing, a question,
// a hint request, a run / submit finished, the learner asked to check the current step, or asked for the
// solution to be broken down in words before any code is written.
export type MentorTrigger = "start" | "pause" | "ask" | "hint" | "tests" | "check" | "breakdown";

// The solution explained in plain words before coding: the idea, the plan, an example walk-through,
// the cost and the traps. Never code.
export type Breakdown = {
  idea: string;
  steps: string[];
  example: string;
  complexity: string;
  pitfalls: string[];
};

export type Severity = "error" | "warning" | "info";

// A problem found in the code, shown as a squiggle plus an inline explanation under the line
export type Annotation = {
  line: number; // 1-based
  severity: Severity;
  message: string;
  // Optional small correction: replace lines line..endLine with code. Shown with Accept / Reject.
  fix?: { line: number; endLine: number; code: string };
  source: "local" | "ai";
};

// One teaching instruction. The learner writes the code; the mentor only says what to do.
export type MentorStep = {
  n: number;
  instruction: string;
  line: number; // where the code for this step should go (1-based)
  ghost?: string; // faint hint shown at the end of that line, never solution code
  code?: string; // Line by line mode only: the code for this step, shown with its explanation
  explain?: string; // Line by line mode only: what that code does and why
  done: boolean;
};

export type MentorTurn = { role: "mentor" | "student"; text: string };

// What the browser sends to /api/mentor
export type MentorRequest = {
  problemId: number;
  language: string;
  mode: MentorMode;
  trigger: MentorTrigger;
  version: number; // editor model version: replies for an older version are dropped
  code: string;
  cursor: { line: number; column: number } | null;
  selection: string;
  recentChanges: string;
  diagnostics: { line: number; severity: Severity; message: string }[];
  tests: string | null;
  question: string;
  phase: MentorPhase;
  steps: { n: number; instruction: string; line: number; done: boolean }[];
  plan: string[]; // the breakdown's steps, when the learner read one: the coding steps follow it
  history: MentorTurn[];
  hintsUsed: number;
  locale: string;
};

// What /api/mentor answers
export type MentorReply = {
  version: number;
  say: string; // spoken and shown in the step card; "" = stay quiet
  verdict: "waiting" | "correct" | "incorrect" | "complete";
  step: { n: number; instruction: string; line: number; ghost: string; code: string; explain: string } | null; // the next (or current) step
  completed: number[]; // steps now validated
  annotations: Annotation[];
  phase: MentorPhase;
  breakdown: Breakdown | null; // only for the "breakdown" trigger
  mock: boolean; // true when the development mock answered, not a real model
};
