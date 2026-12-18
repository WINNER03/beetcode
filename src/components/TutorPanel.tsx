"use client";

// AI tutor, shown as a tab beside the editor. It sees the learner's code and last run, reviews and corrects
// the code, and explains why. Code blocks in the editor's language can be applied to the editor in one click.
import { isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useI18n } from "@/lib/i18n/client";
import { useVoice } from "@/lib/useVoice";
import { MicButton, ReplayButton, VoicePicker, VoiceStatus, VoiceToggle } from "@/components/VoiceControls";

type Message = { role: "user" | "assistant"; content: string };
export type TutorContext = { language: string; code: string; lastRun: string | null; lastRunFailed: boolean };

const storeKey = (problemId: number) => `beetcode:tutor:${problemId}`;
const AUTO_KEY = "beetcode:tutor-auto";

// Code-fence names the model may use for each editor language
const LANG_ALIASES: Record<string, string[]> = {
  python: ["python", "python3", "py"],
  javascript: ["javascript", "js"],
  java: ["java"],
  cpp: ["cpp", "c++", "cc", "cxx"],
};

type ActionId = "review" | "failed" | "hint" | "explain" | "complexity";
const ACTIONS: ActionId[] = ["review", "failed", "hint", "explain", "complexity"];

export default function TutorPanel({
  problemId, slug, signedIn, active, runEvent, getContext, applyCode,
}: {
  problemId: number; slug: string; signedIn: boolean; active: boolean; runEvent: number;
  getContext: () => TutorContext; applyCode: (code: string) => void;
}) {
  const { t, locale } = useI18n();
  const tt = t.tutor;
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code: string; retry: () => void } | null>(null);
  const [draft, setDraft] = useState("");
  const [auto, setAuto] = useState(true);
  const [undo, setUndo] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const seenRun = useRef(runEvent);
  const vt = t.interview.voice;
  const voice = useVoice({ locale, storageKey: "beetcode:tutor-voice", draft, setDraft, onSend: (text) => ask(text) });

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey(problemId)) ?? "null");
      if (Array.isArray(saved)) setMessages(saved);
      setAuto(localStorage.getItem(AUTO_KEY) !== "0");
    } catch {}
  }, [problemId]);

  useEffect(() => {
    try {
      if (messages.length) sessionStorage.setItem(storeKey(problemId), JSON.stringify(messages));
      else sessionStorage.removeItem(storeKey(problemId));
    } catch {}
  }, [messages, problemId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const history: Message[] = [...messages, { role: "user", content: question }];
    setBusy(true);
    setError(null);
    setNote(null);
    setMessages([...history, { role: "assistant", content: "" }]);
    const fail = (code: string) => { setMessages(history.slice(0, -1)); setError({ code, retry: () => ask(question) }); };
    try {
      const ctx = getContext();
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId, messages: history, locale, voice: voice.voiceRef.current, language: ctx.language, code: ctx.code, lastRun: ctx.lastRun }),
      });
      if (!res.ok || !res.body) return fail((await res.json().catch(() => null))?.error ?? "model_error");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: reply }]);
      }
      if (!reply.trim()) fail("model_error");
      else if (voice.voiceRef.current) voice.speak(reply, history.length, true);
    } catch {
      fail("network");
    } finally {
      setBusy(false);
    }
  }

  // A run or submit just finished: if it failed and the tutor is open, explain it without being asked
  const askRef = useRef(ask);
  askRef.current = ask;
  useEffect(() => {
    if (runEvent === seenRun.current) return;
    seenRun.current = runEvent;
    if (!active || !auto || !signedIn) return;
    if (getContext().lastRunFailed) askRef.current(tt.autoAsk);
  }, [runEvent, active, auto, signedIn, getContext, tt.autoAsk]);

  function apply(code: string) {
    if (!confirm(tt.applyConfirm)) return false;
    setUndo(getContext().code);
    applyCode(code);
    setNote(tt.appliedNote);
    return true;
  }

  function restore() {
    if (undo === null) return;
    applyCode(undo);
    setUndo(null);
    setNote(tt.restored);
  }

  function send() {
    voice.reset();
    const text = draft;
    setDraft("");
    ask(text);
  }

  if (!signedIn) {
    return (
      <div className="p-5 text-sm text-zinc-400">
        <Link href={`/login?next=${encodeURIComponent(`/problems/${slug}?tab=tutor`)}`} className="text-rose-400 hover:underline">{tt.signIn}</Link>
      </div>
    );
  }

  const ctx = getContext();
  const editorLang = ctx.language;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-zinc-800 px-4 text-sm">
        <span className="font-medium">🧑‍🏫 {tt.title}</span>
        <VoiceToggle v={voice} label={vt.toggle} />
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400">
          <input
            type="checkbox" checked={auto} className="accent-rose-600"
            onChange={(e) => { setAuto(e.target.checked); try { localStorage.setItem(AUTO_KEY, e.target.checked ? "1" : "0"); } catch {} }}
          />
          {tt.autoFail}
        </label>
        {messages.length > 0 && (
          <button onClick={() => { setMessages([]); setError(null); }} disabled={busy} className="text-xs text-zinc-500 hover:text-zinc-100 disabled:opacity-40">
            {tt.clear}
          </button>
        )}
      </div>

      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="text-sm">
            <p className="leading-relaxed text-zinc-300">{tt.intro}</p>
            <p className="mt-3 text-xs leading-relaxed text-rose-300/90">{voice.voice ? (voice.canListen ? tt.voiceOn : vt.unsupported) : tt.voiceHint}</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[85%] rounded-lg bg-rose-600/20 px-3 py-2 text-sm text-zinc-100" : "text-sm text-zinc-200"}>
              <p className="mb-1 flex items-center gap-2 text-xs font-medium text-zinc-500">
                {m.role === "user" ? tt.you : tt.tutor}
                {m.role === "assistant" && m.content && !(busy && i === messages.length - 1) && (
                  <ReplayButton v={voice} labels={vt} text={m.content} index={i} />
                )}
              </p>
              {m.role === "assistant" ? (
                m.content ? (
                  <div className="interview-md space-y-2 leading-relaxed">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        pre: ({ children }) => (
                          <CodeBlock
                            node={children} editorLang={editorLang} labels={tt}
                            onApply={busy && i === messages.length - 1 ? null : apply}
                          />
                        ),
                      }}
                    >
                      {m.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p className="animate-pulse text-zinc-500">{tt.thinking}</p>
                )
              ) : (
                <p className="whitespace-pre-wrap">{m.content}</p>
              )}
            </div>
          </div>
        ))}
        {error && (
          <p className="text-sm text-red-400">
            {t.interview.errors[error.code] ?? t.interview.errors.model_error}{" "}
            <button onClick={error.retry} className="text-rose-400 underline">{t.interview.retry}</button>
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-zinc-800 p-3">
        {(note || undo !== null) && (
          <p className="mb-2 flex flex-wrap items-center gap-2 text-xs text-emerald-400">
            {note}
            {undo !== null && <button onClick={restore} className="text-rose-400 underline">↶ {tt.restore}</button>}
          </p>
        )}
        <VoiceStatus v={voice} labels={vt} />
        <VoicePicker v={voice} labels={vt} />
        <div className="mb-2 flex flex-wrap gap-1.5">
          {ACTIONS.filter((a) => a !== "failed" || ctx.lastRunFailed).map((a) => (
            <button
              key={a} onClick={() => { voice.reset(); ask(tt.actions[a].ask); }} disabled={busy}
              className={`rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-40 ${
                a === "failed" ? "border-red-500/50 text-red-300 hover:bg-red-500/10" : "border-zinc-700 text-zinc-300 hover:border-rose-500/60 hover:text-rose-300"
              }`}
            >
              {tt.actions[a].label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={tt.placeholder}
            rows={2}
            className="min-h-[2.5rem] flex-1 resize-none rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-rose-500"
          />
          <div className="flex flex-col justify-end gap-2">
            <MicButton v={voice} labels={vt} disabled={busy} />
            <button
              onClick={send} disabled={busy || !draft.trim()}
              className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {tt.send}
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-[11px] text-zinc-600">{tt.poweredBy}{voice.canListen && (voice.voice || voice.listening) ? ` ${vt.privacy}` : ""}</p>
      </div>
    </div>
  );
}

// A fenced code block with Copy, and Apply when it is written in the editor's language
function CodeBlock({ node, editorLang, labels, onApply }: {
  node: ReactNode; editorLang: string;
  labels: { apply: string; applied: string; copy: string; copied: string };
  onApply: ((code: string) => boolean) | null;
}) {
  const [done, setDone] = useState<"copy" | "apply" | null>(null);
  const child = Array.isArray(node) ? node[0] : node;
  const props = isValidElement<{ className?: string; children?: ReactNode }>(child) ? child.props : {};
  const lang = /language-(\S+)/.exec(props.className ?? "")?.[1]?.toLowerCase() ?? "";
  const text = String(props.children ?? "").replace(/\n$/, "");
  const canApply = !!onApply && (LANG_ALIASES[editorLang] ?? [editorLang]).includes(lang);

  const flash = (what: "copy" | "apply") => { setDone(what); setTimeout(() => setDone(null), 1500); };

  return (
    <div className="my-2 overflow-hidden rounded-md border border-zinc-800">
      <div className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-3 py-1 text-[11px] text-zinc-500">
        <span className="font-mono">{lang || "code"}</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(text).then(() => flash("copy"), () => {}); }}
          className="ml-auto hover:text-zinc-100"
        >
          {done === "copy" ? `✓ ${labels.copied}` : labels.copy}
        </button>
        {canApply && (
          <button
            onClick={() => { if (onApply!(text)) flash("apply"); }}
            className="rounded bg-rose-600 px-2 py-0.5 font-medium text-white hover:bg-rose-500"
          >
            {done === "apply" ? `✓ ${labels.applied}` : `⤓ ${labels.apply}`}
          </button>
        )}
      </div>
      <pre className="!m-0 !rounded-none !border-0"><code>{text}</code></pre>
    </div>
  );
}
