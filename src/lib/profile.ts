// Public profiles (/u/<username>). The data comes from the public_profile() function in
// supabase/migrations/20261212000000_profiles.sql, which never exposes an email address.

export const USERNAME_RE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export type PublicProfile = {
  username: string;
  name: string;
  avatar: string | null;
  bio: string;
  location: string;
  website: string;
  is_public: boolean;
  is_me: boolean;
  joined: string;
  solved_ids: number[];
  points: number;
  rank: number;
  ranked: boolean;
  submissions: number;
  accepted: number;
  languages: { language: string; solved: number }[];
  activity: Record<string, number>; // UTC day -> submissions
  recent: { slug: string; title: string; difficulty: "easy" | "medium" | "hard"; language: string; at: string }[];
  streak: { current: number; best: number; total: number };
};

export const LANGUAGE_LABEL: Record<string, string> = { python: "Python3", javascript: "JavaScript", java: "Java", cpp: "C++" };
