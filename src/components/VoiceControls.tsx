"use client";

// Buttons and status line for useVoice, shared by the interviewer and tutor panels
import type { useVoice } from "@/lib/useVoice";
import type { Dict } from "@/lib/i18n/dictionaries";

type Voice = ReturnType<typeof useVoice>;
type Labels = Dict["interview"]["voice"];

export function VoiceToggle({ v, label }: { v: Voice; label: string }) {
  return (
    <button
      onClick={v.toggleVoice}
      aria-pressed={v.voice}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        v.voice ? "border-rose-500 bg-rose-600 text-white" : "border-zinc-700 text-zinc-400 hover:text-zinc-100"
      }`}
    >
      🎙 {label}
    </button>
  );
}

export function VoiceStatus({ v, labels }: { v: Voice; labels: Labels }) {
  if (!(v.listening || v.speaking !== null || v.micProblem || (v.voice && !v.canListen))) return null;
  const problem = v.micProblem === "blocked" ? labels.blocked : v.micProblem === "nomic" ? labels.noMic
    : v.micProblem === "network" ? labels.noService : "";
  return (
    <p className={`mb-2 flex items-center gap-2 text-xs ${problem ? "text-red-400" : "text-rose-300"}`}>
      {v.listening && <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />}
      {problem || (v.listening ? labels.listening : v.speaking !== null ? labels.speaking : labels.unsupported)}
      {v.speaking !== null && <button onClick={v.stopSpeaking} className="text-rose-400 underline">■ {labels.stopSpeaking}</button>}
    </p>
  );
}

export function MicButton({ v, labels, disabled }: { v: Voice; labels: Labels; disabled: boolean }) {
  if (!v.canListen) return null;
  return (
    <button
      onClick={() => (v.listening ? v.stopListening(false) : v.startListening())}
      disabled={disabled}
      title={v.listening ? labels.micStop : labels.mic}
      aria-label={v.listening ? labels.micStop : labels.mic}
      className={`rounded-md border px-3 py-2 text-sm transition-colors disabled:opacity-50 ${
        v.listening ? "border-rose-500 bg-rose-600/20 text-rose-300" : "border-zinc-700 text-zinc-300 hover:border-rose-500 hover:text-rose-300"
      }`}
    >
      {v.listening ? "■" : "🎙"}
    </button>
  );
}

// Which voice reads the replies: the best one by default, or the learner's choice (plays a sample)
export function VoicePicker({ v, labels }: { v: Voice; labels: Labels }) {
  if (!v.voice || v.voices.length < 2) return null;
  const nice = (name: string) => name.replace(/^Microsoft\s+/, "").replace(/\s+-\s+.*$/, "").replace(/\s*\(Natural\)/i, "");
  const human = (name: string) => /natural|neural|premium|enhanced|google/i.test(name);
  return (
    <label className="mb-2 flex items-center gap-2 text-xs text-zinc-500">
      {labels.voiceLabel}
      <select
        value={v.picked}
        onChange={(e) => v.pickVoice(e.target.value)}
        className="min-w-0 max-w-[16rem] flex-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200 outline-none focus:border-rose-500"
      >
        <option value="">{labels.autoVoice}</option>
        {v.voices.map((x) => (
          <option key={x.voiceURI} value={x.voiceURI}>
            {human(x.name) ? "★ " : ""}{nice(x.name)} ({x.lang})
          </option>
        ))}
      </select>
    </label>
  );
}

// Play / stop button shown next to each reply
export function ReplayButton({ v, labels, text, index }: { v: Voice; labels: Labels; text: string; index: number }) {
  return v.speaking === index ? (
    <button onClick={v.stopSpeaking} className="text-rose-400 hover:underline">■ {labels.stopSpeaking}</button>
  ) : (
    <button onClick={() => v.speak(text, index, false)} className="text-zinc-500 hover:text-rose-300" title={labels.replay} aria-label={labels.replay}>🔊</button>
  );
}
