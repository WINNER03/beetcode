"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

type Period = "morning" | "afternoon" | "evening";

// "Good morning, Ada" plus an encouraging line that changes every day. Uses the visitor's own clock,
// so it renders after mount (the server doesn't know their time zone).
export default function Greeting({ name }: { name: string }) {
  const { t } = useI18n();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  if (!now) return <div className="h-[4.5rem]" aria-hidden="true" />;
  const h = now.getHours();
  const period: Period = h >= 5 && h < 12 ? "morning" : h >= 12 && h < 18 ? "afternoon" : "evening";
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
  const quote = t.home.quotes[day % t.home.quotes.length];

  return (
    <div className="beet-rise">
      <p className="flex items-center gap-2 text-xl font-semibold sm:text-2xl">
        <span aria-hidden="true" className="beet-wave inline-block">{period === "evening" ? "🌙" : "☀️"}</span>
        <span className="beet-gradient-text">{t.home.greeting(period, name)}</span>
      </p>
      <p className="mt-1.5 text-zinc-400">{quote}</p>
    </div>
  );
}
