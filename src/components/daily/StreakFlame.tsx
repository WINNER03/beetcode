import Link from "next/link";

// Header pill: the daily streak. Lit once today's challenge is done, dimmed while it is still open.
export default function StreakFlame({ streak, done, title }: { streak: number; done: boolean; title: string }) {
  return (
    <Link
      href="/achievements"
      title={title}
      aria-label={title}
      className={`flex h-8 items-center gap-1 rounded-md border px-2 text-sm font-semibold tabular-nums transition-colors ${
        done ? "border-orange-500/40 bg-orange-500/10 text-orange-400 hover:border-orange-400" : "border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
      }`}
    >
      <span className={done ? "beet-flame" : "opacity-50 grayscale"} aria-hidden="true">🔥</span>
      {streak}
    </Link>
  );
}
