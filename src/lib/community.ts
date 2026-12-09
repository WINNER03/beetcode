// Community discussions: shared types and helpers (client and server).
import type { Locale } from "@/lib/i18n/config";

export const CATEGORIES = ["interview", "study", "feedback", "general"] as const;
export type Category = (typeof CATEGORIES)[number];
export const isCategory = (v: unknown): v is Category => CATEGORIES.includes(v as Category);

export const SORTS = ["active", "newest", "top"] as const;
export type Sort = (typeof SORTS)[number];

export const PAGE_SIZE = 20;
export const LIMITS = { title: 150, body: 10000, reply: 5000 };

export type Discussion = {
  id: number;
  problem_id: number | null;
  category: Category | null;
  title: string;
  body: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  score: number;
  reply_count: number;
  created_at: string;
  updated_at: string;
  last_activity: string;
};

export type Reply = {
  id: number;
  discussion_id: number;
  body: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  created_at: string;
  updated_at: string;
};

export const DISCUSSION_COLUMNS =
  "id, problem_id, category, title, body, author_id, author_name, author_avatar, score, reply_count, created_at, updated_at, last_activity";
export const REPLY_COLUMNS = "id, discussion_id, body, author_id, author_name, author_avatar, created_at, updated_at";

export const SORT_COLUMN: Record<Sort, keyof Discussion> = { active: "last_activity", newest: "created_at", top: "score" };

// "3 hours ago", "il y a 3 heures"
export function timeAgo(iso: string, locale: Locale, now = Date.now()) {
  const secs = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(secs) >= size) return rtf.format(Math.trunc(secs / size), unit);
  }
  return rtf.format(0, "second");
}

export const initialOf = (name: string) => name.trim()[0]?.toUpperCase() ?? "?";
