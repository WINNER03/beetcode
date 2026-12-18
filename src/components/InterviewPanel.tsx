"use client";

// AI mock interviewer, shown as a tab on the problem page. The conversation is kept in sessionStorage,
// so switching tabs or reloading the page does not lose it. Voice mode comes from useVoice.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useI18n } from "@/lib/i18n/client";
import { useVoice } from "@/lib/useVoice";
import InterviewFlowMap from "@/components/InterviewFlowMap";
import { MicButton, ReplayButton, VoicePicker, VoiceStatus, VoiceToggle } from "@/components/VoiceControls";

type Message = { role: "user" | "assistant"; content: string };
type Action = "start" | "reply" | "finish";
type Session = { messages: Message[]; startedAt: number; finished: boolean };
export type InterviewContext = { language: string; code: string; lastRun: string | null };

const storeKey = (problemId: number) => `beetcode:interview:${problemId}`;
const WARN_MINUTES = 40;

export default function InterviewPanel({
  problemId, slug, signedIn, getContext,
}: { problemId: number; slug: string; signedIn: boolean; getContext: () => InterviewContext }) {
  const { t, locale } = useI18n();
  const vt = t.interview.voice;
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<{ code: string; retry: () => void } | null>(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const scroller = useRef<HTMLDivElement>(null);

  const voice = useVoice({ locale, storageKey: "beetcode:interview-voice", draft, setDraft, onSend: (text) => sendText(text) });

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey(problemId)) ?? "null");
      if (saved && Array.isArray(saved.messages)) setSession(saved);
    } catch {}
  }, [problemId]);

  useEffect(() => {
    try {
      if (session) sessionStorage.setItem(storeKey(problemId), JSON.stringify(session));
      else sessionStorage.removeItem(storeKey(problemId));
    } catch {}
  }, [session, problemId]);

  useEffect(() => {
    if (!session || session.finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [session]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [session?.messages]);

  // Send the conversation so far and stream the interviewer's reply into a new assistant message.
  async function call(action: Action, history: Message[], startedAt: number) {
    setBusy(action);
    setError(null);
    const finished = action === "finish";
    setSession({ messages: [...history, { role: "assistant", content: "" }], startedAt, finished: false });
    const retry = () => call(action, history, startedAt);
    // On failure, go back to where we were (the start screen if the interview never began)
    const restore = () => setSession(history.length ? { messages: history, startedAt, finished: false } : null);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId, action, messages: history, locale, voice: voice.voiceRef.current,
          elapsedMin: (Date.now() - startedAt) / 60000,
          ...getContext(),
        }),
      });
      if (!res.ok || !res.body) {
        const code = (await res.json().catch(() => null))?.error ?? "model_error";
        restore();
        setError({ code, retry });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setSession({ messages: [...history, { role: "assistant", content: text }], startedAt, finished: false });
      }
      if (!text.trim()) {
        restore();
        setError({ code: "model_error", retry });
        return;
      }
      setSession({ messages: [...history, { role: "assistant", content: text }], startedAt, finished });
      if (voice.voiceRef.current) voice.speak(text, history.length, !finished);
    } catch {
      restore();
      setError({ code: "network", retry });
    } finally {
      setBusy(null);
    }
  }

  const start = () => call("start", [], Date.now());

  function sendText(raw: string) {
    const text = raw.trim();
    if (!text || busy || !session || session.finished) return;
    setDraft("");
    call("reply", [...session.messages, { role: "user", content: text }], session.startedAt);
  }

  function send() {
    voice.reset();
    sendText(draft);
  }

  function end() {
    if (!session || busy || !confirm(t.interview.endConfirm)) return;
    voice.reset();
    call("finish", session.messages, session.startedAt);
  }

  if (!signedIn) {
    return (
      <div className="p-5 text-sm text-zinc-400">
        <Link href={`/login?next=${encodeURIComponent(`/problems/${slug}?tab=interview`)}`} className="text-rose-400 hover:underline">{t.interview.signIn}</Link>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-5">
        <h2 className="mb-2 text-lg font-semibold">{t.interview.title}</h2>
        <p className="text-sm leading-relaxed text-zinc-300">{t.interview.intro}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-zinc-400">
          {t.interview.tips.map((tip) => <li key={tip}>• {tip}</li>)}
        </ul>
        {error && <ErrorLine message={t.interview.errors[error.code] ?? t.interview.errors.model_error} onRetry={error.retry} label={t.interview.retry} />}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={start} disabled={!!busy}
            className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {busy ? t.interview.thinking : t.interview.start}
          </button>
          <VoiceToggle v={voice} label={vt.toggle} />
        </div>
        {voice.voice && <p className="mt-3 text-xs leading-relaxed text-rose-300/90">{voice.canListen ? vt.on : vt.unsupported}</p>}
        <p className="mt-4 text-xs text-zinc-600">{t.interview.poweredBy}{voice.voice && voice.canListen ? ` ${vt.privacy}` : ""}</p>
        <section className="mt-8 border-t border-zinc-800 pt-6">
          <h3 className="text-center font-semibold">{t.interviewFlow.title}</h3>
          <p className="mb-4 mt-1 text-center text-xs text-zinc-500">{t.interviewFlow.intro}</p>
          <InterviewFlowMap text={t.interviewFlow} compact />
        </section>
      </div>
    );
  }

  const elapsed = Math.max(0, Math.floor((now - session.startedAt) / 1000));
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const late = elapsed / 60 >= WARN_MINUTES;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-zinc-800 px-4 text-sm">
        <span className="font-medium">{t.interview.title}</span>
        {!session.finished && (
          <span className={`font-mono text-xs ${late ? "text-amber-400" : "text-zinc-500"}`}>{clock}</span>
        )}
        <div className="ml-auto flex items-center gap-3">
          <VoiceToggle v={voice} label={vt.toggle} />
          {session.finished ? (
            <button onClick={() => { voice.stopSpeaking(); setSession(null); setError(null); }} className="text-rose-400 hover:underline">
              {t.interview.newInterview}
            </button>
          ) : (
            <button onClick={end} disabled={!!busy || session.messages.length < 2} className="text-zinc-400 hover:text-zinc-100 disabled:opacity-40">
              {t.interview.end}
            </button>
          )}
        </div>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {session.messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[85%] rounded-lg bg-rose-600/20 px-3 py-2 text-sm text-zinc-100" : "text-sm text-zinc-200"}>
              <p className="mb-1 flex items-center gap-2 text-xs font-medium text-zinc-500">
                {m.role === "user" ? t.interview.you : t.interview.interviewer}
                {m.role === "assistant" && m.content && !(busy && i === session.messages.length - 1) && (
                  <ReplayButton v={voice} labels={vt} text={m.content} index={i} />
                )}
              </p>
              {m.role === "assistant" ? (
                m.content ? (
                  <div className="interview-md space-y-2 leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-zinc-500">{busy === "finish" ? t.interview.scoring : t.interview.thinking}</p>
                )
              ) : (
                <p className="whitespace-pre-wrap">{m.content}</p>
              )}
            </div>
          </div>
        ))}
        {error && <ErrorLine message={t.interview.errors[error.code] ?? t.interview.errors.model_error} onRetry={error.retry} label={t.interview.retry} />}
      </div>

      {!session.finished && (
        <div className="shrink-0 border-t border-zinc-800 p-3">
          <VoiceStatus v={voice} labels={vt} />
          <VoicePicker v={voice} labels={vt} />
          <div className="flex gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={t.interview.placeholder}
              rows={2}
              className="min-h-[2.5rem] flex-1 resize-none rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-rose-500"
            />
            <div className="flex flex-col justify-end gap-2">
              <MicButton v={voice} labels={vt} disabled={!!busy} />
              <button
                onClick={send} disabled={!!busy || !draft.trim()}
                className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {t.interview.send}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-600">{t.interview.poweredBy}{voice.canListen && (voice.voice || voice.listening) ? ` ${vt.privacy}` : ""}</p>
        </div>
      )}
    </div>
  );
}

function ErrorLine({ message, onRetry, label }: { message: string; onRetry: () => void; label: string }) {
  return (
    <p className="mt-4 text-sm text-red-400">
      {message}{" "}
      <button onClick={onRetry} className="text-rose-400 underline">{label}</button>
    </p>
  );
}
