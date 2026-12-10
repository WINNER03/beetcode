"use client";

// Settings: show or hide the user on the public leaderboard (a row in leaderboard_optout means hidden).
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

export default function LeaderboardToggle() {
  const { t } = useI18n();
  const [shown, setShown] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    createClient().from("leaderboard_optout").select("user_id").maybeSingle().then(({ data }) => setShown(!data));
  }, []);

  const toggle = async () => {
    if (shown === null) return;
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return; }
    const table = supabase.from("leaderboard_optout");
    const { error } = shown ? await table.insert({ user_id: user.id }) : await table.delete().eq("user_id", user.id);
    setBusy(false);
    if (!error) setShown(!shown);
  };

  return (
    <label className="flex cursor-pointer items-start justify-between gap-6">
      <span>
        <span className="block font-medium text-zinc-100">{t.account.showOnLeaderboard}</span>
        <span className="mt-1 block text-zinc-400">{t.account.leaderboardHelp}</span>
      </span>
      <button
        type="button" role="switch" aria-checked={!!shown} onClick={toggle} disabled={shown === null || busy}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${shown ? "bg-rose-600" : "bg-zinc-700"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${shown ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}
