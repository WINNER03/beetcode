// Compete: assessment formats, versus settings and small helpers shared by client and server.

export type Difficulty = "easy" | "medium" | "hard";

export const POINTS: Record<Difficulty, number> = { easy: 1, medium: 3, hard: 5 };

// Timed assessments, like a company's online coding test
export const ASSESSMENT_KINDS = {
  quick: { problems: ["easy", "medium"] as Difficulty[], minutes: 45 },
  standard: { problems: ["medium", "medium"] as Difficulty[], minutes: 70 },
  hard: { problems: ["medium", "hard"] as Difficulty[], minutes: 90 },
} as const;
export type AssessmentKind = keyof typeof ASSESSMENT_KINDS;
export const isAssessmentKind = (v: unknown): v is AssessmentKind => typeof v === "string" && v in ASSESSMENT_KINDS;

export const VERSUS_MINUTES: Record<Difficulty, number> = { easy: 15, medium: 25, hard: 40 };

export type Assessment = {
  id: number; kind: AssessmentKind; problem_ids: number[]; duration_min: number; started_at: string; finished_at: string | null;
};

export type VersusPlayer = { role: "host" | "guest"; is_me: boolean; name: string; avatar: string | null; attempts: number; best: number | null };
export type VersusState = {
  code: string;
  status: "waiting" | "active" | "finished" | "cancelled";
  difficulty: Difficulty;
  duration_min: number;
  role: "host" | "guest" | "visitor";
  open: boolean;
  host?: string; // visitors only
  now?: string;
  started_at?: string | null;
  ends_at?: string | null;
  finished_at?: string | null;
  winner?: "me" | "opponent" | null;
  problem?: { slug: string; title: string } | null;
  players?: VersusPlayer[];
};

// When an assessment stops counting: the moment it was finished, or when time ran out
export function assessmentEnd(a: Pick<Assessment, "started_at" | "duration_min" | "finished_at">) {
  const timeUp = new Date(a.started_at).getTime() + a.duration_min * 60_000;
  return a.finished_at ? Math.min(new Date(a.finished_at).getTime(), timeUp) : timeUp;
}

// 754 -> "12:34", 4000 -> "1:06:40"
export function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
