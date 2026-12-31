// Reads a public LeetCode profile on the server. LeetCode has no official API, so this uses the same public
// GraphQL endpoint its profile pages use: no login, no password, public data only. Answers are cached for
// an hour per username so profile views do not hit LeetCode each time.
import "server-only";
import { unstable_cache } from "next/cache";
import { LEETCODE_QUERY, LEETCODE_USERNAME_RE, parseLeetCode, type LeetCodeStats } from "./parse";

export type LeetCodeResult = { ok: true; stats: LeetCodeStats } | { ok: false; reason: "not_found" | "unavailable" };

async function load(username: string): Promise<LeetCodeResult> {
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: "https://leetcode.com/", "User-Agent": "Mozilla/5.0 (compatible; Beetcode)" },
      body: JSON.stringify({ query: LEETCODE_QUERY, variables: { u: username } }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store", // caching is done by unstable_cache below
    });
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const stats = parseLeetCode(await res.json());
    return stats ? { ok: true, stats } : { ok: false, reason: "not_found" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

const cached = unstable_cache(
  async (username: string) => {
    const r = await load(username);
    // Throwing keeps a failed look-up out of the cache, so the next view tries again
    if (!r.ok && r.reason === "unavailable") throw new Error("leetcode unavailable");
    return r;
  },
  ["leetcode-profile-v1"],
  { revalidate: 3600 },
);

export async function getLeetCode(username: string): Promise<LeetCodeResult> {
  if (!LEETCODE_USERNAME_RE.test(username)) return { ok: false, reason: "not_found" };
  try {
    return await cached(username.toLowerCase());
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
