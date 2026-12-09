"use client";

// One discussion with its replies. Authors can edit or delete their own post and replies.
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DISCUSSION_COLUMNS, LIMITS, REPLY_COLUMNS, type Discussion, type Reply } from "@/lib/community";
import { useI18n } from "@/lib/i18n/client";
import { useVotes } from "./DiscussionBoard";
import { Byline, PostBody, UpvoteIcon, ghostButton, inputClass, primaryButton, useUserId } from "./parts";

type Row = Discussion & { problems?: { slug: string; title: string } | null };
const edited = (x: { created_at: string; updated_at: string }) =>
  new Date(x.updated_at).getTime() - new Date(x.created_at).getTime() > 60_000;

export default function DiscussionThread({
  id, onBack, backHref, loginNext,
}: { id: number; onBack?: () => void; backHref?: string; loginNext: string }) {
  const { t } = useI18n();
  const c = t.community;
  const userId = useUserId();
  const [post, setPost] = useState<Row | null | undefined>(undefined);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [editing, setEditing] = useState(false);
  const { voted, toggle } = useVotes(userId, post ? [post.id] : []);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("discussions").select(`${DISCUSSION_COLUMNS}, problems(slug, title)`).eq("id", id).maybeSingle(),
      supabase.from("discussion_replies").select(REPLY_COLUMNS).eq("discussion_id", id).order("created_at").limit(500),
    ]).then(([d, r]) => {
      setPost((d.data as unknown as Row) ?? null);
      setReplies((r.data ?? []) as Reply[]);
    });
  }, [id]);

  const back = onBack ? (
    <button onClick={onBack} className="text-sm text-zinc-400 hover:text-zinc-100">← {c.back}</button>
  ) : backHref ? (
    <Link href={backHref} className="text-sm text-zinc-400 hover:text-zinc-100">← {c.back}</Link>
  ) : null;

  if (post === undefined) return <div>{back}<p className="mt-6 text-sm text-zinc-500">{c.loading}</p></div>;
  if (post === null) return <div>{back}<p className="mt-6 text-sm text-zinc-500">{c.notFound}</p></div>;

  const mine = userId === post.author_id;
  const signIn = () => { window.location.href = `/login?next=${encodeURIComponent(loginNext)}`; };

  const vote = async () => {
    if (!userId) return signIn();
    const delta = await toggle(post.id);
    if (delta) setPost({ ...post, score: post.score + delta });
  };

  const remove = async () => {
    if (!confirm(c.deleteConfirm)) return;
    const { error } = await createClient().from("discussions").delete().eq("id", post.id);
    if (error) return alert(c.error);
    if (onBack) onBack(); else window.location.href = backHref ?? "/community";
  };

  return (
    <div>
      {back}
      <article className="mt-4">
        <div className="flex gap-3">
          <button
            onClick={vote} title={c.upvote} aria-pressed={voted.has(post.id)}
            className={`flex w-10 shrink-0 flex-col items-center self-start rounded-md py-1 text-sm font-semibold ${voted.has(post.id) ? "text-rose-400" : "text-zinc-500 hover:text-zinc-200"}`}
          >
            <UpvoteIcon className="h-5 w-5" />
            {post.score}
          </button>
          <div className="min-w-0 flex-1">
            {editing ? (
              <EditPost post={post} onDone={(p) => { if (p) setPost({ ...post, ...p }); setEditing(false); }} />
            ) : (
              <>
                <h1 className="break-words text-xl font-semibold">{post.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Byline name={post.author_name} avatar={post.author_avatar} at={post.created_at} edited={edited(post)} />
                  {post.category && <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">{c.categories[post.category]}</span>}
                  {post.problems && (
                    <Link href={`/problems/${post.problems.slug}`} className="text-xs text-rose-400 hover:text-rose-300">{c.onProblem(post.problems.title)}</Link>
                  )}
                </div>
                <div className="mt-3"><PostBody text={post.body} /></div>
                {mine && (
                  <div className="mt-2 flex gap-1 text-xs">
                    <button onClick={() => setEditing(true)} className="rounded px-2 py-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200">{c.edit}</button>
                    <button onClick={remove} className="rounded px-2 py-1 text-zinc-500 hover:bg-zinc-800 hover:text-red-400">{c.delete}</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </article>

      <section className="mt-6 border-t border-zinc-800 pt-4">
        <h2 className="text-sm font-semibold text-zinc-400">{c.replies(replies.length)}</h2>
        <ul className="mt-3 space-y-3">
          {replies.map((r) => (
            <ReplyItem
              key={r.id} reply={r} mine={userId === r.author_id}
              onChange={(n) => setReplies((prev) => (n ? prev.map((x) => (x.id === n.id ? n : x)) : prev.filter((x) => x.id !== r.id)))}
            />
          ))}
        </ul>
        {userId === null ? (
          <button onClick={signIn} className={`${primaryButton} mt-4`}>{c.signInToReply}</button>
        ) : (
          <ReplyForm discussionId={post.id} onPosted={(r) => setReplies((prev) => [...prev, r])} />
        )}
      </section>
    </div>
  );
}

function EditPost({ post, onDone }: { post: Discussion; onDone: (p: Partial<Discussion> | null) => void }) {
  const { t } = useI18n();
  const c = t.community;
  const [title, setTitle] = useState(post.title);
  const [body, setBody] = useState(post.body);
  const [busy, setBusy] = useState(false);
  const valid = title.trim().length >= 3 && title.length <= LIMITS.title && body.trim().length > 0 && body.length <= LIMITS.body;

  const save = async () => {
    setBusy(true);
    const { data, error } = await createClient()
      .from("discussions").update({ title: title.trim(), body }).eq("id", post.id).select("title, body, updated_at").single();
    setBusy(false);
    if (error) return alert(c.error);
    onDone(data);
  };

  return (
    <div className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.title} className={inputClass} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className={`${inputClass} font-mono`} />
      {body.length > LIMITS.body && <p className="text-xs text-red-400">{c.tooLong(LIMITS.body)}</p>}
      <div className="flex justify-end gap-2">
        <button onClick={() => onDone(null)} className={ghostButton}>{c.cancel}</button>
        <button onClick={save} disabled={!valid || busy} className={primaryButton}>{c.save}</button>
      </div>
    </div>
  );
}

function ReplyItem({ reply, mine, onChange }: { reply: Reply; mine: boolean; onChange: (r: Reply | null) => void }) {
  const { t } = useI18n();
  const c = t.community;
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(reply.body);

  const save = async () => {
    const { data, error } = await createClient()
      .from("discussion_replies").update({ body }).eq("id", reply.id).select(REPLY_COLUMNS).single();
    if (error || !data) return alert(c.error);
    onChange(data as Reply);
    setEditing(false);
  };
  const remove = async () => {
    if (!confirm(c.deleteReplyConfirm)) return;
    const { error } = await createClient().from("discussion_replies").delete().eq("id", reply.id);
    if (error) return alert(c.error);
    onChange(null);
  };

  return (
    <li className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
      <Byline name={reply.author_name} avatar={reply.author_avatar} at={reply.created_at} edited={edited(reply)} />
      {editing ? (
        <div className="mt-2 space-y-2">
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} className={`${inputClass} font-mono`} />
          <div className="flex justify-end gap-2">
            <button onClick={() => { setBody(reply.body); setEditing(false); }} className={ghostButton}>{c.cancel}</button>
            <button onClick={save} disabled={!body.trim() || body.length > LIMITS.reply} className={primaryButton}>{c.save}</button>
          </div>
        </div>
      ) : (
        <div className="mt-1"><PostBody text={reply.body} /></div>
      )}
      {mine && !editing && (
        <div className="mt-1 flex gap-1 text-xs">
          <button onClick={() => setEditing(true)} className="rounded px-2 py-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200">{c.edit}</button>
          <button onClick={remove} className="rounded px-2 py-1 text-zinc-500 hover:bg-zinc-800 hover:text-red-400">{c.delete}</button>
        </div>
      )}
    </li>
  );
}

function ReplyForm({ discussionId, onPosted }: { discussionId: number; onPosted: (r: Reply) => void }) {
  const { t } = useI18n();
  const c = t.community;
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || body.length > LIMITS.reply || busy) return;
    setBusy(true);
    setError("");
    const { data, error } = await createClient()
      .from("discussion_replies").insert({ discussion_id: discussionId, body }).select(REPLY_COLUMNS).single();
    setBusy(false);
    if (error || !data) { setError(c.error); return; }
    onPosted(data as Reply);
    setBody("");
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-2">
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder={c.replyPlaceholder} className={`${inputClass} font-mono`} />
      {body.length > LIMITS.reply && <p className="text-xs text-red-400">{c.tooLong(LIMITS.reply)}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={!body.trim() || body.length > LIMITS.reply || busy} className={primaryButton}>{busy ? c.posting : c.reply}</button>
      </div>
    </form>
  );
}
