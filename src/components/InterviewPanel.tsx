"use client";

// AI mock interviewer, shown as a tab on the problem page. The conversation is kept in sessionStorage,
// so switching tabs or reloading the page does not lose it.
// Voice mode uses the browser's own speech APIs: speechSynthesis reads replies aloud, and
// SpeechRecognition (Chrome, Edge, Safari) turns the candidate's speech into the message text.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useI18n } from "@/lib/i18n/client";
import InterviewFlowMap from "@/components/InterviewFlowMap";

type Message = { role: "user" | "assistant"; content: string };
type Action = "start" | "reply" | "finish";
type Session = { messages: Message[]; startedAt: number; finished: boolean };
export type InterviewContext = { language: string; code: string; lastRun: string | null };

const storeKey = (problemId: number) => `beetcode:interview:${problemId}`;
const VOICE_KEY = "beetcode:interview-voice";
const WARN_MINUTES = 40;
// In voice mode the answer is sent after this much silence
const SILENCE_MS = 3500;

// Minimal typing for the Web Speech recognition API, which TypeScript's DOM library does not include
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
function recognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => Recognition) | null;
}

// Plain text to read aloud: no code blocks, tables or Markdown symbols
function speakable(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .split("\n").filter((line) => !/^\s*\|/.test(line)).join("\n")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/[#*_>~]/g, "")
    .trim();
}

// Chrome stops long utterances after about 15 seconds, so read sentence groups of up to ~200 characters
function chunks(text: string) {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[.!?:])\s+|\n+/)) {
    const s = piece.trim();
    if (!s) continue;
    if (out.length && out[out.length - 1].length + s.length < 200) out[out.length - 1] += ` ${s}`;
    else out.push(s);
  }
  return out;
}

export default function InterviewPanel({
  problemId, slug, signedIn, getContext,
}: { problemId: number; slug: string; signedIn: boolean; getContext: () => InterviewContext }) {
  const { t, locale } = useI18n();
  const v = t.interview.voice;
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<{ code: string; retry: () => void } | null>(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const scroller = useRef<HTMLDivElement>(null);

  const [voice, setVoice] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [micBlocked, setMicBlocked] = useState(false);
  const voiceRef = useRef(false);
  const recognition = useRef<Recognition | null>(null);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heard = useRef("");
  // The latest send function, for speech callbacks created during an earlier render
  const sendRef = useRef<(text: string) => void>(() => {});

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey(problemId)) ?? "null");
      if (saved && Array.isArray(saved.messages)) setSession(saved);
    } catch {}
  }, [problemId]);

  useEffect(() => {
    setCanListen(!!recognitionClass());
    try {
      const on = localStorage.getItem(VOICE_KEY) === "1";
      setVoice(on);
      voiceRef.current = on;
    } catch {}
    return () => {
      recognition.current?.abort();
      if (silence.current) clearTimeout(silence.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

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

  // ---------------------------------------------------------------- voice
  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  }

  function speak(text: string, index: number, thenListen: boolean) {
    if (!("speechSynthesis" in window)) return;
    stopListening(false);
    const synth = window.speechSynthesis;
    synth.cancel();
    const lang = locale === "fr" ? "fr" : "en";
    const voices = synth.getVoices().filter((x) => x.lang.toLowerCase().startsWith(lang));
    const best = voices.find((x) => /natural|online|google/i.test(x.name)) ?? voices[0];
    const parts = chunks(speakable(text));
    if (!parts.length) return;
    setSpeaking(index);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = locale === "fr" ? "fr-FR" : "en-US";
      if (best) u.voice = best;
      if (i === parts.length - 1) {
        u.onend = () => {
          setSpeaking(null);
          if (thenListen && voiceRef.current) startListening();
        };
      }
      synth.speak(u);
    });
  }

  function startListening() {
    const Rec = recognitionClass();
    if (!Rec || recognition.current) return;
    stopSpeaking();
    setMicBlocked(false);
    const rec = new Rec();
    rec.lang = locale === "fr" ? "fr-FR" : "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    const before = draft.trim();
    heard.current = before;
    rec.onresult = (e) => {
      let said = "";
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      const text = [before, said.trim()].filter(Boolean).join(" ");
      heard.current = text;
      setDraft(text);
      // Voice mode: a pause after speaking sends the answer
      if (voiceRef.current) {
        if (silence.current) clearTimeout(silence.current);
        silence.current = setTimeout(() => stopListening(true), SILENCE_MS);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMicBlocked(true);
    };
    rec.onend = () => {
      if (recognition.current === rec) recognition.current = null;
      setListening(false);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recognition.current = null;
    }
  }

  function stopListening(sendIt: boolean) {
    if (silence.current) clearTimeout(silence.current);
    silence.current = null;
    const rec = recognition.current;
    recognition.current = null;
    if (rec) rec.stop();
    setListening(false);
    if (sendIt && heard.current.trim()) sendRef.current(heard.current);
  }

  function toggleVoice() {
    const on = !voice;
    setVoice(on);
    voiceRef.current = on;
    try { localStorage.setItem(VOICE_KEY, on ? "1" : "0"); } catch {}
    if (!on) {
      stopSpeaking();
      stopListening(false);
    }
  }

  // ---------------------------------------------------------------- conversation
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
          problemId, action, messages: history, locale, voice: voiceRef.current,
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
      if (voiceRef.current) speak(text, history.length, !finished);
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
    heard.current = "";
    call("reply", [...session.messages, { role: "user", content: text }], session.startedAt);
  }
  sendRef.current = sendText;

  function send() {
    stopListening(false);
    stopSpeaking();
    sendText(draft);
  }

  function end() {
    if (!session || busy || !confirm(t.interview.endConfirm)) return;
    stopListening(false);
    stopSpeaking();
    call("finish", session.messages, session.startedAt);
  }

  const voiceButton = (
    <button
      onClick={toggleVoice}
      aria-pressed={voice}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        voice ? "border-rose-500 bg-rose-600 text-white" : "border-zinc-700 text-zinc-400 hover:text-zinc-100"
      }`}
    >
      🎙 {v.toggle}
    </button>
  );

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
          {voiceButton}
        </div>
        {voice && <p className="mt-3 text-xs leading-relaxed text-rose-300/90">{canListen ? v.on : v.unsupported}</p>}
        <p className="mt-4 text-xs text-zinc-600">{t.interview.poweredBy}{voice && canListen ? ` ${v.privacy}` : ""}</p>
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
          {voiceButton}
          {session.finished ? (
            <button onClick={() => { stopSpeaking(); setSession(null); setError(null); }} className="text-rose-400 hover:underline">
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
                  speaking === i ? (
                    <button onClick={stopSpeaking} className="text-rose-400 hover:underline">■ {v.stopSpeaking}</button>
                  ) : (
                    <button onClick={() => speak(m.content, i, false)} className="text-zinc-500 hover:text-rose-300" title={v.replay} aria-label={v.replay}>🔊</button>
                  )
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
          {(listening || speaking !== null || micBlocked || (voice && !canListen)) && (
            <p className={`mb-2 flex items-center gap-2 text-xs ${micBlocked ? "text-red-400" : "text-rose-300"}`}>
              {listening && <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />}
              {micBlocked ? v.blocked : listening ? v.listening : speaking !== null ? v.speaking : v.unsupported}
            </p>
          )}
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
              {canListen && (
                <button
                  onClick={() => (listening ? stopListening(false) : startListening())}
                  disabled={!!busy}
                  title={listening ? v.micStop : v.mic}
                  aria-label={listening ? v.micStop : v.mic}
                  className={`rounded-md border px-3 py-2 text-sm transition-colors disabled:opacity-50 ${
                    listening ? "border-rose-500 bg-rose-600/20 text-rose-300" : "border-zinc-700 text-zinc-300 hover:border-rose-500 hover:text-rose-300"
                  }`}
                >
                  {listening ? "■" : "🎙"}
                </button>
              )}
              <button
                onClick={send} disabled={!!busy || !draft.trim()}
                className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {t.interview.send}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-600">{t.interview.poweredBy}{canListen && (voice || listening) ? ` ${v.privacy}` : ""}</p>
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
