import type { Localized } from "@/lib/i18n/config";

export type L = Localized;

/** A link from a session to existing Beetcode content (a Learn lesson or a problem filter) */
export type RelatedLink = { href: string; label: L };

export type Session = {
  /** "08:30" */
  start: string;
  end: string;
  title: L;
  /** Talk, Pair practice, Workshop… */
  format: L;
  related?: RelatedLink[];
};

/** A block of extra notes under a day: a numbered loop, a bullet list… */
export type DayNote = { title: L; items: L[]; ordered?: boolean };

export type Day = {
  title: L;
  /** Shows a "No AI today" badge */
  noAi?: boolean;
  sessions: Session[];
  notes?: DayNote[];
  /** Highlighted rule for the day */
  rule?: L;
  takeHome?: L;
};

export type ChecklistItem = {
  /** Stable id: saved in the database, so never rename it once people have ticked it */
  id: string;
  label: L;
};

export type JudgingCriterion = { id: string; label: L; weight: number };

export type Partner = { name: string; logo?: string; href?: string };

export type Program = {
  slug: string;
  title: L;
  tagline: L;
  summary: L;
  days: number;
  hoursPerDay: number;
  preWork: L;
  /** Editable: shown as-is */
  location: L;
  /** Free text such as "March 9–11, 2027", or null while not decided */
  dates: L | null;
  participants: L;
  prerequisites: L[];
  outcomes: L[];
  preWorkChecklist: ChecklistItem[];
  schedule: Day[];
  finalActivity: L;
  hackathon: { theme: L; examples: L[]; rules: L[]; judging: JudgingCriterion[] };
  /** All must be met. Ids are stable so attendance or certificate features can refer to them later. */
  certificate: { id: string; label: L }[];
  /** Empty list shows editable placeholders. No government seals or embassy logos. */
  partners: Partner[];
};
