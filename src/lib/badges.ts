// Badges are worked out from data we already have (solved problems, accepted languages, daily
// streaks), so there is nothing extra to store and they appear as soon as they are earned.
// Names and descriptions live in the i18n dictionary under `badges`, keyed by id.

export type BadgeStats = {
  solved: number;
  totalProblems: number;
  solvedHard: number;
  totalHard: number;
  languages: number;        // distinct languages with an accepted submission
  bestTopic: number;        // best completion of a topic with 8+ problems, as solved count...
  bestTopicTotal: number;   // ...out of that topic's size
  bestStreak: number;       // daily challenge streak
  dailyTotal: number;       // daily challenges completed
};

export type Badge = { id: string; icon: string; have: number; need: number; earned: boolean; tier: "bronze" | "silver" | "gold" };

export function computeBadges(s: BadgeStats): Badge[] {
  const rules: [string, string, number, number, Badge["tier"]][] = [
    ["first-accept", "🎯", s.solved, 1, "bronze"],
    ["ten-solved", "🌱", s.solved, 10, "bronze"],
    ["fifty-solved", "⛰️", s.solved, 50, "silver"],
    ["all-solved", "🏆", s.solved, Math.max(s.totalProblems, 1), "gold"],
    ["first-hard", "💪", s.solvedHard, 1, "silver"],
    ["all-hard", "🛡️", s.solvedHard, Math.max(s.totalHard, 1), "gold"],
    ["polyglot", "🌍", s.languages, 4, "silver"],
    ["topic-master", "🧠", s.bestTopic, Math.max(s.bestTopicTotal, 8), "silver"],
    ["streak-3", "✨", s.bestStreak, 3, "bronze"],
    ["streak-7", "🔥", s.bestStreak, 7, "silver"],
    ["streak-30", "🚀", s.bestStreak, 30, "gold"],
    ["daily-50", "📅", s.dailyTotal, 50, "gold"],
  ];
  return rules.map(([id, icon, have, need, tier]) => ({ id, icon, have, need, tier, earned: have >= need }));
}

/** Best topic completion among topics with at least 8 problems. */
export function bestTopic(all: { id: number; tags: string[] }[], solvedIds: Set<number>) {
  const size: Record<string, number> = {}, done: Record<string, number> = {};
  for (const p of all) for (const t of p.tags) {
    size[t] = (size[t] ?? 0) + 1;
    if (solvedIds.has(p.id)) done[t] = (done[t] ?? 0) + 1;
  }
  let best = { have: 0, need: 8 };
  for (const [t, n] of Object.entries(size)) {
    if (n < 8) continue;
    const have = done[t] ?? 0;
    // Prefer the topic closest to done (by share), then the bigger one
    if (have / n > best.have / best.need || (have / n === best.have / best.need && n > best.need)) best = { have, need: n };
  }
  return best;
}
