"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { COMPANIES, COMPANY_NAMES, companySlug } from "@/lib/study/companies";
import { STUDY_LISTS } from "@/lib/study/lists";

export type ProblemRow = {
  id: number;
  slug: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  order_index: number;
  status: string | null;
  acceptance: number | null;
};

const DIFFS = [
  { id: "easy", text: "text-emerald-400", tile: "bg-emerald-600" },
  { id: "medium", text: "text-amber-400", tile: "bg-amber-600" },
  { id: "hard", text: "text-red-400", tile: "bg-red-700" },
] as const;

const SIDEBAR_TOPICS = 10;

type Props = {
  problems: ProblemRow[];
  signedIn: boolean;
  initialTopic?: string;
  initialDifficulty?: string;
  initialCompany?: string;
};

export default function PracticeBoard({ problems, signedIn, initialTopic = "", initialDifficulty = "all", initialCompany = "" }: Props) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const topicLabel = t.topic;
  const [diff, setDiff] = useState(initialDifficulty);
  const [topic, setTopic] = useState(initialTopic);
  const [company, setCompany] = useState(COMPANY_NAMES.includes(initialCompany) ? initialCompany : "");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"topic" | "order">("topic");
  const [menuOpen, setMenuOpen] = useState(true);
  const [allTopics, setAllTopics] = useState(false);

  // Every tag with its problem count, most common first
  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of problems) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [problems]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return problems.filter((p) =>
      (diff === "all" || p.difficulty === diff) &&
      (!topic || p.tags.includes(topic)) &&
      (!company || COMPANIES[company].includes(p.slug)) &&
      (!term || p.title.toLowerCase().includes(term) || p.tags.some((t) => t.includes(term))),
    );
  }, [problems, diff, topic, company, q]);

  // Sections of the table: one per main topic, or a single flat list
  const sections = useMemo(() => {
    if (topic) return [{ name: topicLabel(topic), rows: shown }];
    if (view === "order") return [{ name: t.board.allProblems, rows: shown }];
    const groups = new Map<string, ProblemRow[]>();
    for (const p of shown) {
      const key = p.tags[0] ?? "other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    return [...groups.entries()].map(([key, rows]) => ({ name: topicLabel(key), rows }));
  }, [shown, topic, view, t, topicLabel]);

  const solved = problems.filter((p) => p.status === "solved").length;
  const attempted = problems.filter((p) => p.status === "attempted").length;

  const pickRandom = () => {
    const pool = shown.filter((p) => p.status !== "solved");
    const from = pool.length ? pool : shown;
    if (from.length) router.push(`/problems/${from[Math.floor(Math.random() * from.length)].slug}`);
  };

  const heading = topic ? topicLabel(topic) : company ? company : diff === "all" ? t.board.heading : t.difficulty[diff as ProblemRow["difficulty"]];
  const visibleTopics = allTopics ? topics : topics.slice(0, SIDEBAR_TOPICS);

  const menuItem = (active: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
      active ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
    }`;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 lg:flex-row">
      {/* ---------- Menu ---------- */}
      {menuOpen ? (
        <aside className="h-fit shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-3 lg:sticky lg:top-6 lg:w-64">
          <div className="flex items-center justify-between border-b border-zinc-800 px-2 pb-3 pt-1">
            <span className="font-semibold">{t.board.menu}</span>
            <button onClick={() => setMenuOpen(false)} title={t.board.hideMenu} aria-label={t.board.hideMenu} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v14M20 12H9M13 8l-4 4 4 4" /></svg>
            </button>
          </div>

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.board.problems}</p>
          <button className={menuItem(diff === "all" && !topic && !company)} onClick={() => { setDiff("all"); setTopic(""); setCompany(""); }}>
            <span>{t.board.allProblems}</span><span className="text-xs text-zinc-500">{problems.length}</span>
          </button>
          {DIFFS.map((d) => (
            <button key={d.id} className={menuItem(diff === d.id)} onClick={() => setDiff(diff === d.id ? "all" : d.id)}>
              <span className={diff === d.id ? d.text : ""}>{t.difficulty[d.id]}</span>
              <span className="text-xs text-zinc-500">{problems.filter((p) => p.difficulty === d.id).length}</span>
            </button>
          ))}

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.board.topics}</p>
          {visibleTopics.map(([tag, n]) => (
            <button key={tag} className={menuItem(topic === tag)} onClick={() => setTopic(topic === tag ? "" : tag)}>
              <span>{topicLabel(tag)}</span><span className="text-xs text-zinc-500">{n}</span>
            </button>
          ))}
          {topics.length > SIDEBAR_TOPICS && (
            <button className="w-full px-3 py-2 text-left text-sm text-rose-400 hover:text-rose-300" onClick={() => setAllTopics(!allTopics)}>
              {allTopics ? t.board.showFewer : t.board.showAllTopics(topics.length)}
            </button>
          )}

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500" title={t.study.companyNote}>
            {t.study.companies} <span aria-hidden className="cursor-help normal-case text-zinc-600">ⓘ</span>
          </p>
          {COMPANY_NAMES.map((name) => (
            <Link key={name} href={`/companies/${companySlug(name)}`} className={menuItem(company === name)}>
              <span>{name}</span><span className="text-xs text-zinc-500">{problems.filter((p) => COMPANIES[name].includes(p.slug)).length}</span>
            </Link>
          ))}

          <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.study.studyLists}</p>
          {STUDY_LISTS.map((l) => (
            <Link key={l.slug} href={`/lists/${l.slug}`} className={menuItem(false)}>
              <span>{l.title[locale]}</span><span className="text-xs text-zinc-500">{l.problems.length}</span>
            </Link>
          ))}
          <Link href="/roadmap" className={menuItem(false)}><span>{t.study.roadmap}</span></Link>
          <Link href="/review" className={menuItem(false)}><span>{t.study.review}</span></Link>
          <Link href="/cheatsheets" className={menuItem(false)}><span>{t.study.cheatSheets}</span></Link>
        </aside>
      ) : (
        <button
          onClick={() => setMenuOpen(true)} title={t.board.showMenu} aria-label={t.board.showMenu}
          className="h-fit w-fit shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-400 hover:text-zinc-100 lg:sticky lg:top-6"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      )}

      {/* ---------- Main column ---------- */}
      <div className="min-w-0 flex-1">
        <div className="grid gap-4 sm:grid-cols-3">
          {DIFFS.map((d) => {
            const count = problems.filter((p) => p.difficulty === d.id).length;
            const active = diff === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setDiff(active ? "all" : d.id)}
                className={`beet-lift flex items-center gap-4 rounded-2xl border bg-zinc-900 p-4 text-left transition-colors hover:border-zinc-600 ${active ? "border-rose-500" : "border-zinc-800"}`}
              >
                <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-bold ${d.tile}`}>{count}</span>
                <span>
                  <span className="block font-semibold">{t.board.diffProblems(t.difficulty[d.id])}</span>
                  <span className="block text-sm text-zinc-400">{t.board.blurb[d.id]}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
          <div className="min-w-0">
            <h1 className="text-5xl font-bold tracking-tight">
              {heading}<span className="text-rose-500">.</span>
            </h1>
            <p className="mt-4 max-w-md text-zinc-400">
              {topic || company || diff !== "all"
                ? t.board.filtered(shown.length, problems.length)
                : t.board.unfiltered(problems.length)}
            </p>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3">
            <Tile label={t.board.solved} value={signedIn ? `${solved}/${problems.length}` : "–"} dot="bg-emerald-500" />
            <Tile label={t.board.attempted} value={signedIn ? String(attempted) : "–"} dot="bg-amber-500" />
            <Tile label={t.board.toGo} value={signedIn ? String(problems.length - solved) : String(problems.length)} dot="bg-rose-500" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-sm font-medium">
            {([["topic", t.board.byTopic], ["order", t.board.inOrder]] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`rounded-lg px-4 py-2 ${view === id ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {(topic || company || diff !== "all") && (
            <button onClick={() => { setTopic(""); setDiff("all"); setCompany(""); }} className="text-sm text-rose-400 hover:text-rose-300">
              {t.board.clearFilters}
            </button>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.board.search}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-3 outline-none placeholder:text-zinc-500 focus:border-rose-500"
            />
          </div>
          <button
            onClick={pickRandom} title={t.board.random} aria-label={t.board.random}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-zinc-400 hover:text-zinc-100"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
          </button>
        </div>

        {sections.map((s) => (
          <section key={s.name} className="mt-8">
            <h2 className="mb-3 text-center font-semibold">{s.name}</h2>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-4 border-b border-zinc-800 px-6 py-4 text-xs font-medium uppercase tracking-wide text-zinc-400">
                <span className="w-14">{t.board.colStatus}</span>
                <span className="flex-1">{t.board.colProblem}</span>
                <span className="hidden w-24 text-right sm:inline">{t.board.colAcceptance}</span>
                <span className="w-20 text-right">{t.board.colDifficulty}</span>
              </div>
              <ul className="divide-y divide-zinc-800">
                {s.rows.map((p) => {
                  const d = DIFFS.find((x) => x.id === p.difficulty)!;
                  return (
                    <li key={p.id}>
                      <Link href={`/problems/${p.slug}`} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-800/50">
                        <span className="flex w-14 justify-start pl-2">
                          <StatusMark status={p.status} labels={t.board} />
                        </span>
                        <span className="flex-1 font-medium">
                          <span className="mr-2 text-zinc-500">{p.order_index}.</span>{p.title}
                        </span>
                        <span className="hidden w-24 text-right text-sm text-zinc-400 sm:inline" title={t.board.acceptanceRate}>
                          {p.acceptance == null ? "–" : `${p.acceptance.toFixed(1)}%`}
                        </span>
                        <span className={`w-20 text-right text-sm font-semibold ${d.text}`}>{t.difficulty[d.id]}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))}
        {!shown.length && (
          <p className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-8 text-center text-zinc-500">{t.board.noMatch}</p>
        )}
      </div>
    </div>
  );
}

function Tile({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-4 py-3">
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
        <span className={`h-2 w-2 rounded-full ${dot}`} />{label}
      </p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

function StatusMark({ status, labels }: { status: string | null; labels: { solved: string; attempted: string; notStarted: string } }) {
  if (status === "solved") {
    return (
      <span title={labels.solved} className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
      </span>
    );
  }
  if (status === "attempted") {
    return <span title={labels.attempted} className="h-6 w-6 rounded-full border-2 border-amber-500 bg-amber-500/20" />;
  }
  return <span title={labels.notStarted} className="h-6 w-6 rounded-full border-2 border-zinc-700" />;
}
