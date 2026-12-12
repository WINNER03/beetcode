import type { Dict } from "@/lib/i18n/dictionaries";

// A year of submissions, one square per UTC day, weeks as columns (newest on the right).
export default function Heatmap({ activity, t, dateLocale }: { activity: Record<string, number>; t: Dict; dateLocale: string }) {
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const end = new Date(today); // fill the current week to Saturday
  end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - 6);

  const weeks: { day: string; n: number; future: boolean }[][] = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() === 0) weeks.push([]);
    const day = d.toISOString().slice(0, 10);
    weeks[weeks.length - 1].push({ day, n: activity[day] ?? 0, future: d > today });
  }
  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
  const fill = ["bg-zinc-800", "bg-rose-500/25", "bg-rose-500/50", "bg-rose-500/75", "bg-rose-500"];
  const total = Object.values(activity).reduce((a, b) => a + b, 0);
  const active = Object.values(activity).filter((n) => n > 0).length;
  const fmt = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString(dateLocale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="font-medium">{t.profile.submissionsYear(total)}</p>
        <p className="text-zinc-500">{t.profile.activeDays(active)}</p>
      </div>
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="flex w-max gap-[3px]">
          {weeks.map((w, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {w.map((c) => (
                <span
                  key={c.day}
                  title={c.future ? undefined : t.profile.dayTip(c.n, fmt(c.day))}
                  className={`h-[11px] w-[11px] rounded-[3px] ${c.future ? "opacity-0" : fill[level(c.n)]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-zinc-500">
        {t.profile.less}
        {fill.map((f) => <span key={f} className={`h-[10px] w-[10px] rounded-[3px] ${f}`} />)}
        {t.profile.more}
      </div>
    </div>
  );
}
