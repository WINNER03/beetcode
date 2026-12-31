import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { DATE_LOCALE } from "@/lib/i18n/config";
import { timeAgo } from "@/lib/community";
import { bestTopic, computeBadges } from "@/lib/badges";
import { LANGUAGE_LABEL, USERNAME_RE, type PublicProfile } from "@/lib/profile";
import Avatar from "@/components/Avatar";
import Heatmap from "@/components/profile/Heatmap";
import ShareButton from "@/components/profile/ShareButton";
import CommunityStats, { type ProfileStats } from "@/components/profile/CommunityStats";
import LeetCodeCard from "@/components/profile/LeetCodeCard";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ username: string }> };

async function load(username: string) {
  const handle = decodeURIComponent(username).toLowerCase();
  if (!USERNAME_RE.test(handle)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_profile", { handle });
  const profile = (data as PublicProfile | null) ?? null;
  // Accounts without a name get "Beetcoder 1a2b" from public_name(); the username reads better.
  if (profile && /^Beetcoder [0-9a-f]{4}$/.test(profile.name)) profile.name = profile.username;
  return { supabase, profile };
}

export async function generateMetadata({ params }: Params) {
  const { username } = await params;
  const res = await load(username);
  const p = res?.profile;
  if (!p) return { title: "Beetcode" };
  return {
    title: `${p.name} (@${p.username}) · Beetcode`,
    description: `${p.solved_ids.length} problems solved on Beetcode.${p.bio ? " " + p.bio : ""}`,
    robots: p.is_public ? undefined : { index: false },
  };
}

const diffBar: Record<string, string> = { easy: "bg-emerald-500", medium: "bg-amber-500", hard: "bg-red-500" };
const diffText: Record<string, string> = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };

export default async function ProfilePage({ params }: Params) {
  const { username } = await params;
  const res = await load(username);
  if (!res?.profile) notFound();
  const { supabase, profile: p } = res;
  const { locale, t } = await getI18n();
  const dateLocale = DATE_LOCALE[locale];

  const [{ data: problems }, { data: certData }, { data: statsData }, { data: lcData }] = await Promise.all([
    supabase.from("problems").select("id, slug, difficulty, tags"),
    supabase.rpc("profile_certificates", { handle: p.username }),
    supabase.rpc("profile_stats", { handle: p.username }),
    // The linked LeetCode username, if any (same visibility as the profile)
    supabase.rpc("profile_leetcode", { handle: p.username }).then((r) => r, () => ({ data: null })),
    // Count this visit (signed-in visitors other than the owner, once a day; ignored otherwise)
    p.is_me ? null : supabase.rpc("record_profile_view", { handle: p.username }).then(() => null, () => null),
  ]);
  const leetcode = typeof lcData === "string" ? lcData : "";
  const stats = (statsData as ProfileStats | null) ?? {
    views: 0, views_week: 0, solutions: 0, solutions_week: 0, discuss: 0, discuss_week: 0,
    reputation: 0, reputation_week: 0, max_streak: p.streak.best, years: [],
  };
  const certs = (certData ?? []) as { id: string; list_title: string; problems: number; issued_at: string }[];
  const all = (problems ?? []) as { id: number; slug: string; difficulty: "easy" | "medium" | "hard"; tags: string[] }[];
  const solved = new Set(p.solved_ids);
  const byDiff = (["easy", "medium", "hard"] as const).map((d) => ({
    d, total: all.filter((x) => x.difficulty === d).length, done: all.filter((x) => x.difficulty === d && solved.has(x.id)).length,
  }));
  const topic = bestTopic(all, solved);
  const badges = computeBadges({
    solved: solved.size, totalProblems: all.length,
    solvedHard: byDiff[2].done, totalHard: byDiff[2].total,
    languages: p.languages.length, bestTopic: topic.have, bestTopicTotal: topic.need,
    bestStreak: p.streak.best, dailyTotal: p.streak.total,
  });
  const earned = badges.filter((b) => b.earned);
  const pct = all.length ? solved.size / all.length : 0;
  const ring = 2 * Math.PI * 52;
  const joined = new Date(p.joined).toLocaleDateString(dateLocale, { month: "long", year: "numeric" });
  const maxLang = Math.max(1, ...p.languages.map((l) => l.solved));

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      {p.is_me && !p.is_public && (
        <p className="beet-rise mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300">
          🔒 {t.profile.privateNote}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[19rem_1fr]">
        {/* ------------------------------------------------------------ identity */}
        <aside className="beet-rise h-fit rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <div className="rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-orange-400 p-[3px]">
              <div className="rounded-full bg-zinc-900 p-[3px]">
                <Avatar src={p.avatar} initial={p.name.trim()[0]?.toUpperCase() ?? "?"} size={88} />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold">{p.name}</h1>
              <p className="truncate text-sm text-zinc-500">@{p.username}</p>
            </div>
          </div>
          {p.bio && <p className="mt-4 text-sm leading-relaxed text-zinc-300">{p.bio}</p>}
          <ul className="mt-4 space-y-1.5 text-sm text-zinc-400">
            {p.location && <li className="flex items-center gap-2"><span aria-hidden="true">📍</span>{p.location}</li>}
            {p.website && (
              <li className="flex items-center gap-2">
                <span aria-hidden="true">🔗</span>
                <a href={p.website} target="_blank" rel="noopener noreferrer nofollow ugc" className="truncate text-rose-400 hover:underline">
                  {p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              </li>
            )}
            <li className="flex items-center gap-2"><span aria-hidden="true">🗓️</span>{t.profile.joined(joined)}</li>
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-5 text-center">
            <div>
              <p className="text-xs text-zinc-500">{t.profile.rank}</p>
              <p className="mt-1 text-lg font-bold">{p.ranked ? `#${p.rank}` : "–"}</p>
              <p className="text-xs text-zinc-500">{p.ranked ? t.profile.points(p.points) : t.profile.unranked}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">{t.profile.dailyStreak}</p>
              <p className="mt-1 text-lg font-bold">
                <span className={p.streak.current ? "beet-flame" : "opacity-40 grayscale"} aria-hidden="true">🔥</span> {p.streak.current}
              </p>
              <p className="text-xs text-zinc-500">{t.profile.best(p.streak.best)}</p>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            {p.is_me && (
              <Link href="/settings#profile" className="flex flex-1 items-center justify-center rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-500">
                {t.profile.edit}
              </Link>
            )}
            <ShareButton path={`/u/${p.username}`} title={`${p.name} · Beetcode`} />
          </div>
          <CommunityStats stats={stats} t={t} />
        </aside>

        <div className="min-w-0 space-y-6">
          {/* -------------------------------------------------------- solved + badges */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="beet-rise-2 flex flex-col justify-center rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <div className="flex items-center gap-6">
                <div className="relative h-32 w-32 shrink-0">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" className="stroke-zinc-800" />
                    <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" strokeLinecap="round" className="beet-ring stroke-rose-500"
                      strokeDasharray={ring} strokeDashoffset={ring * (1 - pct)} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">{solved.size}</span>
                    <span className="text-xs text-zinc-500">{t.profile.of(all.length)}</span>
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  {byDiff.map((x) => (
                    <div key={x.d}>
                      <div className="flex justify-between text-sm">
                        <span className={diffText[x.d]}>{t.difficulty[x.d]}</span>
                        <span className="font-mono text-zinc-400">{x.done}<span className="text-zinc-600">/{x.total}</span></span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                        <div className={`h-full rounded-full ${diffBar[x.d]}`} style={{ width: `${x.total ? (x.done / x.total) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-5 border-t border-zinc-800 pt-4 text-sm text-zinc-400">
                {t.profile.acceptance}: <span className="font-semibold text-zinc-100">{p.submissions ? `${((p.accepted / p.submissions) * 100).toFixed(1)}%` : "–"}</span>
              </p>
            </section>

            <section className="beet-rise-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">{t.profile.badges}</h2>
                <span className="text-sm text-zinc-500">{earned.length}/{badges.length}</span>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {badges.map((b) => {
                  const text = t.badges[b.id];
                  return (
                    <div key={b.id} title={`${text?.name ?? b.id}: ${text?.desc ?? ""}`}
                      className={`flex aspect-square items-center justify-center rounded-xl border text-2xl transition-transform hover:scale-110 ${
                        b.earned ? "border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-rose-500/10" : "border-zinc-800 opacity-30 grayscale"
                      }`}>
                      {b.icon}
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-zinc-500">{t.profile.dailyDone(p.streak.total)}</p>
            </section>
          </div>

          {/* ------------------------------------------------------------- LeetCode */}
          {leetcode ? (
            <LeetCodeCard username={leetcode} beetSlugs={new Set(all.map((x) => x.slug))} t={t} locale={locale} />
          ) : p.is_me ? (
            <section className="beet-rise-3 flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900 p-5">
              <p className="min-w-0 flex-1 text-sm text-zinc-400">{t.profile.lc.linkCta}</p>
              <Link href="/settings#profile" className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-500">{t.profile.lc.link}</Link>
            </section>
          ) : null}

          {/* --------------------------------------------------------- certificates */}
          {(certs.length > 0 || p.is_me) && (
            <section className="beet-rise-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <h2 className="font-semibold">{t.certificate.certificates}</h2>
              {certs.length === 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-zinc-700 p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xl grayscale" aria-hidden="true">🎓</span>
                  <p className="min-w-0 flex-1 text-sm text-zinc-400">{t.certificate.emptyProfile}</p>
                  <Link href="/lists" className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-500">
                    {t.certificate.browseLists} →
                  </Link>
                </div>
              )}
              <ul className="mt-4 grid gap-3 empty:hidden sm:grid-cols-2 lg:grid-cols-3">
                {certs.map((c) => (
                  <li key={c.id}>
                    <Link href={`/certificate/${c.id}`} className="beet-lift flex items-center gap-3 rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-500/10 to-orange-400/10 p-3 hover:border-rose-500/60">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-orange-400 text-xl" aria-hidden="true">🎓</span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{c.list_title}</span>
                        <span className="block text-xs text-zinc-400">
                          {t.profile.problemsSolved(c.problems)} · {new Date(c.issued_at).toLocaleDateString(dateLocale, { month: "short", year: "numeric", timeZone: "UTC" })}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* -------------------------------------------------------------- heatmap */}
          <section className="beet-rise-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <Heatmap handle={p.username} initial={p.activity} years={stats.years} longestStreak={stats.max_streak} />
          </section>

          {/* ------------------------------------------------- languages + recent */}
          <div className="grid gap-6 md:grid-cols-[1fr_1.6fr]">
            <section className="beet-rise-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <h2 className="font-semibold">{t.profile.languages}</h2>
              {p.languages.length ? (
                <ul className="mt-4 space-y-3">
                  {p.languages.map((l) => (
                    <li key={l.language}>
                      <div className="flex justify-between text-sm">
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">{LANGUAGE_LABEL[l.language] ?? l.language}</span>
                        <span className="text-zinc-400">{t.profile.problemsSolved(l.solved)}</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-zinc-800">
                        <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400" style={{ width: `${(l.solved / maxLang) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-4 text-sm text-zinc-500">–</p>}
            </section>

            <section className="beet-rise-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
              <h2 className="font-semibold">{t.profile.recent}</h2>
              {p.recent.length ? (
                <ul className="mt-3 divide-y divide-zinc-800">
                  {p.recent.map((r) => (
                    <li key={r.slug}>
                      <Link href={`/problems/${r.slug}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-rose-400">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${diffBar[r.difficulty]}`} aria-hidden="true" />
                          <span className="truncate">{r.title}</span>
                        </span>
                        <span className="shrink-0 text-xs text-zinc-500">{LANGUAGE_LABEL[r.language] ?? r.language} · {timeAgo(r.at, locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-4 text-sm text-zinc-500">{t.profile.noRecent}</p>}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
