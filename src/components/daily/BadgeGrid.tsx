"use client";

import { useI18n } from "@/lib/i18n/client";
import type { Badge } from "@/lib/badges";

const tierRing: Record<Badge["tier"], string> = {
  bronze: "from-orange-700 via-amber-500 to-orange-700",
  silver: "from-slate-400 via-slate-200 to-slate-400",
  gold: "from-amber-500 via-yellow-200 to-amber-500",
};

// Earned badges glow in their tier colour; locked ones are greyed out with a progress bar.
export default function BadgeGrid({ badges }: { badges: Badge[] }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {badges.map((b, i) => {
        const text = t.badges[b.id] ?? { name: b.id, desc: "" };
        const pct = Math.min(100, Math.round((b.have / b.need) * 100));
        return (
          <div
            key={b.id}
            style={{ animationDelay: `${i * 40}ms` }}
            className={`beet-rise beet-lift flex flex-col items-center rounded-2xl border p-4 text-center ${
              b.earned ? "border-zinc-700 bg-zinc-900" : "border-zinc-800 bg-zinc-900/50"
            }`}
          >
            <div className={`rounded-full bg-gradient-to-br p-[3px] ${b.earned ? tierRing[b.tier] + " beet-badge-glow" : "from-zinc-800 to-zinc-800"}`}>
              <div className={`flex h-16 w-16 items-center justify-center rounded-full bg-zinc-950 text-3xl ${b.earned ? "" : "opacity-40 grayscale"}`}>
                {b.earned ? b.icon : "🔒"}
              </div>
            </div>
            <p className={`mt-3 text-sm font-semibold ${b.earned ? "text-zinc-100" : "text-zinc-400"}`}>{text.name}</p>
            <p className="mt-1 text-xs leading-snug text-zinc-500">{text.desc}</p>
            {b.earned ? (
              <span className="mt-3 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">✓ {t.achievements.unlocked}</span>
            ) : (
              <div className="mt-3 w-full">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-zinc-500">{t.achievements.progress(b.have, b.need)}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
