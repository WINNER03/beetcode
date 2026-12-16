import type { Dict } from "@/lib/i18n/dictionaries";

// The founder's DSA newsletter on LinkedIn: one problem a day, explained.
export const NEWSLETTER_URL = "https://www.linkedin.com/newsletters/dsa-big-o-notation-7106511440181661696/";

export default function NewsletterCard({ t, className = "" }: { t: Dict; className?: string }) {
  const n = t.newsletter;
  return (
    <a
      href={NEWSLETTER_URL} target="_blank" rel="noopener noreferrer"
      className={`beet-lift group flex items-center gap-4 rounded-2xl border border-sky-500/30 bg-gradient-to-r from-sky-500/10 to-rose-500/10 p-5 hover:border-sky-500/60 ${className}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0a66c2] text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45Z" /></svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{n.title}</span>
        <span className="mt-0.5 block text-sm text-zinc-400">{n.blurb}</span>
      </span>
      <span className="shrink-0 rounded-md bg-[#0a66c2] px-3 py-1.5 text-sm font-medium text-white group-hover:bg-[#004182]">{n.follow}</span>
    </a>
  );
}
