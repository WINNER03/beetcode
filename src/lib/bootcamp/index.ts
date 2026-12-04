import type { Program } from "./types";
import { codeBuilders } from "./code-builders";

export type { Program, Day, Session, ChecklistItem, JudgingCriterion, Partner } from "./types";

// Add new programs here; each gets a page at /bootcamp/<slug>.
export const PROGRAMS: Program[] = [codeBuilders];

export const findProgram = (slug: string) => PROGRAMS.find((p) => p.slug === slug) ?? null;
