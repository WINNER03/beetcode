// Unit tests for the LeetCode profile link (pure parsing only; no network). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { leetcodeUsernameFrom, parseLeetCode } from "../src/lib/leetcode/parse.ts";

test("a username or any form of profile link gives the username", () => {
  assert.equal(leetcodeUsernameFrom("jadjano"), "jadjano");
  assert.equal(leetcodeUsernameFrom("  @jadjano "), "jadjano");
  assert.equal(leetcodeUsernameFrom("https://leetcode.com/u/jadjano/"), "jadjano");
  assert.equal(leetcodeUsernameFrom("leetcode.com/u/jadjano"), "jadjano");
  assert.equal(leetcodeUsernameFrom("https://www.leetcode.com/jadjano/?tab=solved"), "jadjano");
  assert.equal(leetcodeUsernameFrom("Some_User-1"), "Some_User-1");
  assert.equal(leetcodeUsernameFrom(""), "");
  assert.equal(leetcodeUsernameFrom("https://example.com/u/jadjano"), null);
  assert.equal(leetcodeUsernameFrom("two words"), null);
  assert.equal(leetcodeUsernameFrom("<script>"), null);
});

const SAMPLE = {
  data: {
    matchedUser: {
      username: "jadjano",
      profile: { ranking: 506911, userAvatar: "https://assets.leetcode.com/users/jadjano/avatar.png" },
      submitStatsGlobal: { acSubmissionNum: [
        { difficulty: "All", count: 310 }, { difficulty: "Easy", count: 98 }, { difficulty: "Medium", count: 169 }, { difficulty: "Hard", count: 43 },
      ] },
      userCalendar: { streak: 11, totalActiveDays: 19, submissionCalendar: JSON.stringify({ "1798243200": 40, "1700000000": 3 }) },
    },
    allQuestionsCount: [{ difficulty: "All", count: 4157 }, { difficulty: "Easy", count: 983 }, { difficulty: "Medium", count: 2168 }, { difficulty: "Hard", count: 1006 }],
    userContestRanking: null,
    recentAcSubmissionList: [
      { title: "Happy Number", titleSlug: "happy-number", timestamp: "1798328331" },
      { title: "Happy Number", titleSlug: "happy-number", timestamp: "1798328000" },
      { title: "Bad", titleSlug: "../../evil", timestamp: "1" },
      { title: "Two Sum", titleSlug: "two-sum", timestamp: "1798300000" },
    ],
  },
};

test("parseLeetCode reads the public stats and cleans the recent list", () => {
  const s = parseLeetCode(SAMPLE, new Date("2026-12-31T00:00:00Z"));
  assert.ok(s);
  assert.equal(s.username, "jadjano");
  assert.deepEqual(s.solved, { all: 310, easy: 98, medium: 169, hard: 43 });
  assert.equal(s.totals.all, 4157);
  assert.equal(s.ranking, 506911);
  assert.equal(s.streak, 11);
  assert.equal(s.activeThisYear, 1); // the 2023 day is older than a year
  assert.equal(s.contest, null);
  assert.deepEqual(s.recent.map((r) => r.slug), ["happy-number", "two-sum"]);
  assert.match(s.recent[0].at, /^2026-12-/);
});

test("parseLeetCode: unknown user, contests, and junk", () => {
  assert.equal(parseLeetCode({ data: { matchedUser: null } }), null);
  assert.equal(parseLeetCode(null), null);
  assert.equal(parseLeetCode({ errors: [{ message: "That user does not exist." }] }), null);
  const withContest = parseLeetCode({ data: { ...SAMPLE.data, userContestRanking: { rating: 1712.6, attendedContestsCount: 9, topPercentage: 12.3 } } });
  assert.deepEqual(withContest?.contest, { rating: 1713, attended: 9, topPercentage: 12.3 });
  const noAvatar = parseLeetCode({ data: { ...SAMPLE.data, matchedUser: { ...SAMPLE.data.matchedUser, profile: { userAvatar: "javascript:x" } } } });
  assert.equal(noAvatar?.avatar, "");
  assert.equal(noAvatar?.ranking, null);
});
