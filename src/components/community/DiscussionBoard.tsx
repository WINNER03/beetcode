"use client";

// A list of discussions with sorting, search, upvotes and a "New post" form.
// Two uses: the Discuss tab of a problem (problemId set) and the /community forum (category filter).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORIES, DISCUSSION_COLUMNS, LIMITS, PAGE_SIZE, SORTS, SORT_COLUMN,
  type Category, type Discussion, type Sort,
} from "@/lib/community";
import { useI18n } from "@/lib/i18n/client";
import { Byline, CommentIcon, UpvoteIcon, ghostButton, inputClass, primaryButton, useUserId } from "./parts";

export type Filter = Category | "all" | "problems";
type Row = Discussion & { problems?: { slug: string; title: string } | null };

export function useVotes(userId: string | null | undefined, ids: number[]) {
  const [voted, setVoted] = useState<Set<number>>(new Set());
  const key = ids.join(",");
  useEffect(() => {
    if (!userId || !key) return;
    createClient()
      .from("discussion_votes").select("discussion_id").in("discussion_id", key.split(",").map(Number))
      .then(({ data }) => setVoted((prev) => new Set([...prev, ...(data ?? []).map((r) => r.discussion_id as number)])));
  }, [userId, key]);

  // Optimistic toggle; returns the score change so the caller can update its row
  const toggle = useCallback(async (id: number): Promise<number> => {
    const supabase = createClient();
    const had = voted.has(id);
    setVoted((prev) => { const n = new Set(prev); if (had) n.delete(id); else n.add(id); return n; });
    const { error } = had
      ? await supabase.from("discussion_votes").delete().eq("discussion_id", id)
      : await supabase.from("discussion_votes").insert({ discussion_id: id });
    if (error) {
      setVoted((prev) => { const n = new Set(prev); if (had) n.add(id); else n.delete(id); return n; });
      return 0;
    }
    return had ? -1 : 1;
  }, [voted]);

  return { voted, toggle };
}

export default function DiscussionBoard({
  problemId, filter = "all", onOpen, loginNext,
}: {
  problemId?: number;
  filter?: Filter;
  onOpen?: (id: number) => void; // problem tab: open the thread in place instead of navigating
  loginNext: string;
}) {
  const { t } = useI18n();
  const c = t.community;
  const userId = useUserId();
  const [sort, setSort] = useState<Sort>(problemId ? "top" : "active");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [composing, setComposing] = useState(false);
  const { voted, toggle } = useVotes(userId, (rows ?? []).map((r) => r.id));

  // Debounce the search box
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(async (offset: number) => {
    let q = createClient()
      .from("discussions")
      .select(problemId ? DISCUSSION_COLUMNS : `${DISCUSSION_COLUMNS}, problems(slug, title)`)
      .order(SORT_COLUMN[sort], { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (problemId) q = q.eq("problem_id", problemId);
    else if (filter === "problems") q = q.not("problem_id", "is", null);
    else if (filter !== "all") q = q.eq("category", filter);
    if (search) q = q.ilike("title", `%${search.replace(/[%_\\]/g, "\\$&")}%`);
    const { data, error } = await q;
    if (error) { setFailed(true); return; }
    const page = (data ?? []) as unknown as Row[];
    setFailed(false);
    setRows((prev) => (offset ? [...(prev ?? []), ...page] : page));
    setMore(page.length === PAGE_SIZE);
  }, [problemId, filter, sort, search]);

  useEffect(() => { setRows(null); load(0); }, [load]);

  const vote = async (id: number) => {
    if (!userId) { window.location.href = `/login?next=${encodeURIComponent(loginNext)}`; return; }
    const delta = await toggle(id);
    if (delta) setRows((prev) => prev?.map((r) => (r.id === id ? { ...r, score: r.score + delta } : r)) ?? null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query} onChange={(e) => setQuery(e.target.value)} placeholder={c.search} aria-label={c.search}
          className={`${inputClass} min-w-0 flex-1 sm:max-w-xs`}
        />
        <select
          value={sort} onChange={(e) => setSort(e.target.value as Sort)}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-sm text-zinc-300"
          aria-label="Sort"
        >
          {SORTS.map((s) => <option key={s} value={s}>{c.sorts[s]}</option>)}
        </select>
        <div className="ml-auto">
          {userId === null ? (
            <Link href={`/login?next=${encodeURIComponent(loginNext)}`} className={primaryButton}>{c.signInToPost}</Link>
          ) : (
            <button onClick={() => setComposing(true)} disabled={!userId || composing} className={primaryButton}>+ {c.newPost}</button>
          )}
        </div>
      </div>

      {composing && (
        <NewPost
          problemId={problemId}
          defaultCategory={filter !== "all" && filter !== "problems" ? filter : "general"}
          onCancel={() => setComposing(false)}
          onPosted={(d) => { setComposing(false); setRows((prev) => [d, ...(prev ?? [])]); if (onOpen) onOpen(d.id); }}
        />
      )}

      {problemId && <p className="mt-3 text-xs text-zinc-500">{c.spoiler}</p>}

      <div className="mt-4">
        {failed && <p className="rounded-lg border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm text-red-300">{c.error}</p>}
        {!failed && rows === null && <p className="px-1 py-6 text-sm text-zinc-500">{c.loading}</p>}
        {rows && rows.length === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-10 text-center text-sm text-zinc-500">
            {search ? c.noMatch : problemId ? c.emptyProblem : c.empty}
          </p>
        )}
        {rows && rows.length > 0 && (
          <ul className="divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            {rows.map((d) => {
              const inner = (
                <>
                  <span className="block truncate font-medium text-zinc-100">{d.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Byline name={d.author_name} avatar={d.author_avatar} at={d.created_at} />
                    {d.category && !problemId && (
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">{c.categories[d.category]}</span>
                    )}
                    {d.problems && <span className="truncate text-[11px] text-zinc-500">{c.onProblem(d.problems.title)}</span>}
                  </span>
                </>
              );
              return (
                <li key={d.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                  <button
                    onClick={() => vote(d.id)} title={c.upvote} aria-pressed={voted.has(d.id)}
                    className={`flex w-10 shrink-0 flex-col items-center rounded-md py-1 text-xs font-semibold ${voted.has(d.id) ? "text-rose-400" : "text-zinc-500 hover:text-zinc-200"}`}
                  >
                    <UpvoteIcon />
                    {d.score}
                  </button>
                  {onOpen ? (
                    <button onClick={() => onOpen(d.id)} className="min-w-0 flex-1 text-left hover:opacity-90">{inner}</button>
                  ) : (
                    <Link href={`/community/${d.id}`} className="min-w-0 flex-1 hover:opacity-90">{inner}</Link>
                  )}
                  <span className="flex shrink-0 items-center gap-1 text-xs text-zinc-500" title={c.replies(d.reply_count)}>
                    <CommentIcon /> {d.reply_count}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {more && (
          <button onClick={() => load(rows?.length ?? 0)} className={`${ghostButton} mt-3 w-full border border-zinc-800`}>{c.loadMore}</button>
        )}
      </div>
    </div>
  );
}

function NewPost({
  problemId, defaultCategory, onCancel, onPosted,
}: { problemId?: number; defaultCategory: Category; onCancel: () => void; onPosted: (d: Discussion) => void }) {
  const { t } = useI18n();
  const c = t.community;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const valid = title.trim().length >= 3 && title.length <= LIMITS.title && body.trim().length > 0 && body.length <= LIMITS.body;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    const { data, error } = await createClient()
      .from("discussions")
      .insert(problemId ? { problem_id: problemId, title: title.trim(), body } : { category, title: title.trim(), body })
      .select(DISCUSSION_COLUMNS)
      .single();
    setBusy(false);
    if (error || !data) { setError(c.error); return; }
    onPosted(data as unknown as Discussion);
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <input
        value={title} onChange={(e) => setTitle(e.target.value)} placeholder={c.titlePlaceholder} maxLength={LIMITS.title}
        className={inputClass} autoFocus aria-label={c.titlePlaceholder}
      />
      {!problemId && (
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          {c.category}
          <select
            value={category} onChange={(e) => setCategory(e.target.value as Category)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-200"
          >
            {CATEGORIES.map((k) => <option key={k} value={k}>{c.categories[k]}</option>)}
          </select>
        </label>
      )}
      <textarea
        value={body} onChange={(e) => setBody(e.target.value)} rows={8}
        placeholder={problemId ? c.problemBodyPlaceholder : c.bodyPlaceholder}
        className={`${inputClass} font-mono`} aria-label={c.bodyPlaceholder}
      />
      {body.length > LIMITS.body && <p className="text-xs text-red-400">{c.tooLong(LIMITS.body)}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">{c.rules}</p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={onCancel} className={ghostButton}>{c.cancel}</button>
          <button type="submit" disabled={!valid || busy} className={primaryButton}>{busy ? c.posting : c.post}</button>
        </div>
      </div>
    </form>
  );
}
