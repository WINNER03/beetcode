"use client";

// Versus: two players race on the same surprise problem; the first accepted submission wins.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Avatar from "@/components/Avatar";
import { useUserId } from "@/components/community/parts";
import { VERSUS_MINUTES, clock, type Difficulty, type VersusPlayer, type VersusState } from "@/lib/compete";
import { useI18n } from "@/lib/i18n/client";
import { useNow } from "./Assessment";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const DIFF_TEXT: Record<Difficulty, string> = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };
type Match = { code: string; status: string; difficulty: Difficulty; created_at: string; result: "won" | "lost" | "draw" | null; opponent: string | null };

// Polls the match state. The server clock offset keeps both players' timers in step.
export function useVersus(code: string, everyMs = 3000) {
  const [state, setState] = useState<VersusState | null | undefined>(undefined);
  const [offset, setOffset] = useState(0);
  const refresh = useCallback(async () => {
    const { data, error } = await createClient().rpc("versus_state", { match_code: code });
    if (error) return;
    const s = data as VersusState | null;
    if (s?.now) setOffset(new Date(s.now).getTime() - Date.now());
    setState(s);
  }, [code]);
  const done = state?.status === "finished" || state?.status === "cancelled";
  useEffect(() => {
    refresh();
    if (done) return;
    const id = setInterval(refresh, everyMs);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(id); window.removeEventListener("focus", refresh); };
  }, [refresh, everyMs, done]);
  return { state, offset, refresh };
}

// ------------------------------------------------------------------ create or join
export function VersusHome() {
  const { locale, t } = useI18n();
  const v = t.compete.versus;
  const router = useRouter();
  const userId = useUserId();
  const [diff, setDiff] = useState<Difficulty>("medium");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);

  useEffect(() => {
    if (!userId) return;
    createClient().rpc("my_versus", { max_rows: 10 }).then(({ data }) => setMatches((data ?? []) as Match[]));
  }, [userId]);

  const create = async () => {
    setBusy(true);
    setError("");
    const { data, error } = await createClient().rpc("create_versus", { diff });
    if (error || !data) { setBusy(false); setError(t.compete.error); return; }
    router.push(`/compete/versus/${data}`);
  };

  if (userId === null) {
    return <Link href="/login?next=/compete/versus" className="inline-block rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">{t.compete.signIn}</Link>;
  }

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="font-semibold">{v.create}</h2>
          <p className="mt-3 text-sm text-zinc-400">{t.compete.difficulty}</p>
          <div className="mt-2 flex gap-2">
            {DIFFS.map((d) => (
              <button
                key={d} onClick={() => setDiff(d)} aria-pressed={diff === d}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm ${diff === d ? "border-rose-500 bg-rose-500/10" : "border-zinc-800 hover:border-zinc-600"}`}
              >
                <span className={DIFF_TEXT[d]}>{t.difficulty[d]}</span>
                <span className="block text-xs text-zinc-500">{t.compete.minutes(VERSUS_MINUTES[d])}</span>
              </button>
            ))}
          </div>
          <button onClick={create} disabled={!userId || busy} className="mt-4 w-full rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500 disabled:opacity-50">
            {busy ? v.creating : v.create}
          </button>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (/^[0-9A-F]{6}$/.test(c)) router.push(`/compete/versus/${c}`); }}
          className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
        >
          <h2 className="font-semibold">{v.join}</h2>
          <input
            value={code} onChange={(e) => setCode(e.target.value)} placeholder={v.codePlaceholder} maxLength={6} aria-label={v.join}
            className="mt-3 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-lg uppercase tracking-[0.3em] placeholder:text-zinc-700 focus:border-rose-500 focus:outline-none"
          />
          <button type="submit" disabled={!/^[0-9a-fA-F]{6}$/.test(code.trim())} className="mt-4 w-full rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-800 disabled:opacity-50">
            {v.joinButton}
          </button>
        </form>
      </div>

      <section className="mt-10">
        <h2 className="font-semibold">{v.recent}</h2>
        {matches && matches.length === 0 && <p className="mt-3 text-sm text-zinc-500">{v.none}</p>}
        {matches && matches.length > 0 && (
          <ul className="mt-3 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            {matches.map((m) => {
              const label = m.result ?? (m.status as "waiting" | "active" | "cancelled");
              const color = m.result === "won" ? "text-emerald-400" : m.result === "lost" ? "text-red-400" : "text-zinc-400";
              return (
                <li key={m.code}>
                  <Link href={`/compete/versus/${m.code}`} className="flex items-center gap-4 px-4 py-3 text-sm hover:bg-zinc-800/50">
                    <span className={`w-16 text-xs ${DIFF_TEXT[m.difficulty]}`}>{t.difficulty[m.difficulty]}</span>
                    <span className="flex-1 truncate">{m.opponent ? v.vs(m.opponent) : v.waitingOpponent}</span>
                    <span className="hidden text-zinc-500 sm:inline">{new Date(m.created_at).toLocaleDateString(locale, { dateStyle: "medium" })}</span>
                    <span className={`w-24 text-right font-medium ${color}`}>{v.results[label] ?? label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ the match room
export function VersusRoom({ code }: { code: string }) {
  const { t } = useI18n();
  const v = t.compete.versus;
  const userId = useUserId();
  const { state, offset, refresh } = useVersus(code);
  const now = useNow(500) + offset;
  const [copied, setCopied] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const link = typeof window !== "undefined" ? `${window.location.origin}/compete/versus/${code}` : "";

  // Ping when the race starts, so a waiting host notices
  const wasWaiting = useRef(false);
  useEffect(() => {
    if (state?.status === "waiting") wasWaiting.current = true;
    if (state?.status === "active" && wasWaiting.current && document.hidden) document.title = `⚡ ${v.go} · Beetcode`;
  }, [state?.status, v.go]);

  if (userId === null) {
    return <Link href={`/login?next=/compete/versus/${code}`} className="inline-block rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">{t.compete.signIn}</Link>;
  }
  if (state === undefined) return <p className="text-sm text-zinc-500">…</p>;
  if (state === null) return <p className="text-zinc-400">{v.notFound}</p>;

  const join = async () => {
    setJoining(true);
    setError("");
    const { error } = await createClient().rpc("join_versus", { match_code: code });
    setJoining(false);
    if (error) setError(error.message.includes("not_open") ? v.closed : t.compete.error);
    refresh();
  };
  const leave = async (confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    await createClient().rpc("leave_versus", { match_code: code });
    refresh();
  };

  const header = (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-500">{v.title}</p>
        <p className="mt-1 text-sm">
          <span className={DIFF_TEXT[state.difficulty]}>{t.difficulty[state.difficulty]}</span>
          <span className="text-zinc-500"> · {t.compete.minutes(state.duration_min)} · </span>
          <span className="font-mono text-zinc-400">{state.code}</span>
        </p>
      </div>
    </div>
  );

  // Someone opening an invite
  if (state.role === "visitor") {
    return (
      <div>
        {header}
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center">
          {state.open ? (
            <>
              <p className="text-lg font-semibold">{v.invited(state.host ?? "?")}</p>
              <button onClick={join} disabled={joining} className="mt-5 rounded-lg bg-rose-600 px-6 py-2.5 font-medium hover:bg-rose-500 disabled:opacity-50">{v.accept}</button>
              {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
            </>
          ) : (
            <p className="text-zinc-400">{v.closed}</p>
          )}
        </div>
      </div>
    );
  }

  const me = state.players?.find((p) => p.is_me);
  const them = state.players?.find((p) => !p.is_me);
  const startsAt = state.started_at ? new Date(state.started_at).getTime() : 0;
  const endsAt = state.ends_at ? new Date(state.ends_at).getTime() : 0;
  const counting = state.status === "active" && now < startsAt;

  return (
    <div>
      {header}

      {state.status === "waiting" && (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="flex items-center gap-2 font-semibold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> {v.waitingOpponent}
          </p>
          <p className="mt-4 text-sm text-zinc-400">{v.shareLink}</p>
          <div className="mt-2 flex gap-2">
            <input readOnly value={link} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-300" />
            <button
              onClick={() => { navigator.clipboard.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
              className="shrink-0 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500"
            >
              {copied ? v.copied : v.copy}
            </button>
          </div>
          <button onClick={() => leave()} className="mt-5 text-sm text-zinc-500 hover:text-zinc-300">{v.cancel}</button>
        </div>
      )}

      {state.status !== "waiting" && (
        <>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <PlayerCard player={me} label={v.you} />
            <div className="text-center">
              {state.status === "active" && !counting && (
                <>
                  <p className="text-xs uppercase tracking-wide text-zinc-500">{t.compete.timeLeft}</p>
                  <p className={`font-mono text-3xl font-bold ${endsAt - now < 3 * 60_000 ? "text-red-400" : ""}`}>{clock(endsAt - now)}</p>
                </>
              )}
              {counting && <p className="font-mono text-2xl font-bold text-amber-300">{v.startsIn(Math.ceil((startsAt - now) / 1000))}</p>}
              {state.status !== "active" && <p className="text-2xl font-bold text-zinc-600">VS</p>}
            </div>
            <PlayerCard player={them} />
          </div>

          {state.status === "active" && !counting && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {state.problem ? (
                <Link href={`/problems/${state.problem.slug}?vs=${state.code}`} className="rounded-lg bg-rose-600 px-6 py-2.5 font-medium hover:bg-rose-500">
                  {v.openProblem}: {state.problem.title}
                </Link>
              ) : (
                <p className="text-sm text-zinc-500">…</p>
              )}
              <button onClick={() => leave(v.resignConfirm)} className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-400 hover:bg-zinc-800">{v.resign}</button>
            </div>
          )}

          {(state.status === "finished" || state.status === "cancelled") && (
            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center">
              <p className={`text-xl font-bold ${state.winner === "me" ? "text-emerald-400" : state.winner === "opponent" ? "text-red-400" : "text-zinc-300"}`}>
                {state.status === "cancelled" ? v.cancelled : state.winner === "me" ? v.youWon : state.winner === "opponent" ? v.youLost : v.draw}
              </p>
              {state.problem && (
                <Link href={`/problems/${state.problem.slug}`} className="mt-2 inline-block text-sm text-rose-400 hover:text-rose-300">{state.problem.title}</Link>
              )}
              <div className="mt-4">
                <Link href="/compete/versus" className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500">{v.rematch}</Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PlayerCard({ player, label }: { player?: VersusPlayer; label?: string }) {
  const { t } = useI18n();
  const v = t.compete.versus;
  if (!player) return <div />;
  return (
    <div className="flex flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-center">
      <Avatar src={player.avatar} initial={player.name.trim()[0]?.toUpperCase() ?? "?"} size={44} />
      <p className="mt-2 max-w-full truncate font-medium">{player.name}{label && <span className="text-zinc-500"> ({label})</span>}</p>
      <p className="mt-1 text-xs text-zinc-500">{v.attempts(player.attempts)}</p>
      {player.best !== null && <p className="text-xs text-zinc-500">{v.best(Math.round(player.best * 100))}</p>}
    </div>
  );
}
