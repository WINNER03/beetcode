// Linking a learner's public LeetCode profile: pure helpers (no network), so they can be unit-tested.

export const LEETCODE_USERNAME_RE = /^[A-Za-z0-9_-]{1,40}$/;

// "jadjano", "@jadjano", "leetcode.com/u/jadjano/", "https://leetcode.com/jadjano" -> "jadjano".
// Returns "" for an empty input and null when it is not a username or a LeetCode profile link.
export function leetcodeUsernameFrom(input: string): string | null {
  const v = input.trim();
  if (!v) return "";
  const link = v.match(/^(?:https?:\/\/)?(?:www\.)?leetcode\.(?:com|cn)\/(?:u\/)?([^/?#\s]+)\/?(?:[?#].*)?$/i);
  const name = link ? link[1] : v.replace(/^@/, "");
  return LEETCODE_USERNAME_RE.test(name) ? name : null;
}

export type LeetCodeStats = {
  username: string;
  avatar: string;
  ranking: number | null; // global ranking
  solved: { all: number; easy: number; medium: number; hard: number };
  totals: { all: number; easy: number; medium: number; hard: number }; // problems on LeetCode
  streak: number;
  activeDays: number;
  activeThisYear: number; // days with a submission in the last 365 days
  contest: { rating: number; attended: number; topPercentage: number | null } | null;
  recent: { title: string; slug: string; at: string }[]; // last accepted problems, newest first
  fetchedAt: string;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && /^\d+(\.\d+)?$/.test(v) ? Number(v) : 0);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function byDifficulty(list: unknown) {
  const out = { all: 0, easy: 0, medium: 0, hard: 0 };
  if (!Array.isArray(list)) return out;
  for (const x of list) {
    const key = typeof x?.difficulty === "string" ? x.difficulty.toLowerCase() : "";
    if (key in out) out[key as keyof typeof out] = num(x.count);
  }
  return out;
}

// The answer of LeetCode's public GraphQL endpoint -> LeetCodeStats, or null when the user does not exist
export function parseLeetCode(json: unknown, now = new Date()): LeetCodeStats | null {
  const data = (json as { data?: Record<string, unknown> } | null)?.data;
  const user = data?.matchedUser as Record<string, unknown> | null | undefined;
  if (!user || typeof user.username !== "string") return null;
  const profile = (user.profile ?? {}) as Record<string, unknown>;
  const calendar = (user.userCalendar ?? {}) as Record<string, unknown>;

  let activeThisYear = 0;
  try {
    const days = JSON.parse(text(calendar.submissionCalendar, 200000) || "{}") as Record<string, number>;
    const since = now.getTime() / 1000 - 365 * 86400;
    activeThisYear = Object.entries(days).filter(([ts, n]) => Number(ts) >= since && n > 0).length;
  } catch {}

  const contestRaw = data?.userContestRanking as Record<string, unknown> | null | undefined;
  const contest = contestRaw && num(contestRaw.attendedContestsCount) > 0
    ? { rating: Math.round(num(contestRaw.rating)), attended: num(contestRaw.attendedContestsCount), topPercentage: contestRaw.topPercentage == null ? null : num(contestRaw.topPercentage) }
    : null;

  const recentRaw = Array.isArray(data?.recentAcSubmissionList) ? data.recentAcSubmissionList : [];
  const seen = new Set<string>();
  const recent: LeetCodeStats["recent"] = [];
  for (const r of recentRaw as Record<string, unknown>[]) {
    const slug = text(r?.titleSlug, 120);
    if (!/^[a-z0-9-]+$/.test(slug) || seen.has(slug)) continue; // the same problem accepted twice shows once
    seen.add(slug);
    const ts = num(r.timestamp);
    recent.push({ title: text(r.title, 160) || slug, slug, at: new Date(ts * 1000).toISOString() });
  }

  const avatar = text(profile.userAvatar, 300);
  return {
    username: user.username,
    avatar: /^https:\/\//.test(avatar) ? avatar : "",
    ranking: num(profile.ranking) || null,
    solved: byDifficulty((user.submitStatsGlobal as Record<string, unknown> | undefined)?.acSubmissionNum),
    totals: byDifficulty(data?.allQuestionsCount),
    streak: num(calendar.streak),
    activeDays: num(calendar.totalActiveDays),
    activeThisYear,
    contest,
    recent: recent.slice(0, 15),
    fetchedAt: now.toISOString(),
  };
}

export const LEETCODE_QUERY = `query beetcodeProfile($u: String!) {
  matchedUser(username: $u) {
    username
    profile { ranking userAvatar }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    userCalendar { streak totalActiveDays submissionCalendar }
  }
  allQuestionsCount { difficulty count }
  userContestRanking(username: $u) { rating attendedContestsCount topPercentage }
  recentAcSubmissionList(username: $u, limit: 20) { title titleSlug timestamp }
}`;
