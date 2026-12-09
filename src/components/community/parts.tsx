"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createClient } from "@/lib/supabase/client";
import Avatar from "@/components/Avatar";
import { initialOf, timeAgo } from "@/lib/community";
import { useI18n } from "@/lib/i18n/client";

// The signed-in user's id: undefined while loading, null when signed out.
export function useUserId() {
  const [id, setId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setId(data.user?.id ?? null));
  }, []);
  return id;
}

// User-written Markdown. Raw HTML is not rendered (react-markdown escapes it), and links open in a new tab.
export function PostBody({ text }: { text: string }) {
  return (
    <div className="prose-beet post-md break-words text-sm leading-relaxed text-zinc-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-rose-400 underline hover:text-rose-300">{children}</a>
          ),
          img: () => null,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export function Byline({ name, avatar, at, edited }: { name: string; avatar: string | null; at: string; edited?: boolean }) {
  const { locale, t } = useI18n();
  return (
    <span className="flex min-w-0 items-center gap-2 text-xs text-zinc-500">
      <Avatar src={avatar} initial={initialOf(name)} size={20} />
      <span className="truncate font-medium text-zinc-300">{name}</span>
      <span>·</span>
      <time dateTime={at} title={new Date(at).toLocaleString(locale)} className="shrink-0">{timeAgo(at, locale)}</time>
      {edited && <span className="shrink-0">({t.community.edited})</span>}
    </span>
  );
}

export function UpvoteIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 ${className}`} aria-hidden>
      <path d="M10 3.5 3.5 11h4v5.5h5V11h4L10 3.5Z" />
    </svg>
  );
}

export function CommentIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden>
      <path d="M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
    </svg>
  );
}

export const inputClass =
  "w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-rose-500 focus:outline-none";
export const primaryButton =
  "rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50";
export const ghostButton = "rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100";
