"use client";

// Voice for the AI panels (interviewer, tutor), using the browser's own speech APIs:
// speechSynthesis reads replies aloud, and SpeechRecognition (Chrome, Edge, Safari) turns speech into the
// message text. In voice mode a pause after speaking sends the message, and after a reply is read aloud
// the mic listens again, so the conversation runs hands-free.
import { useEffect, useRef, useState } from "react";

// In voice mode the message is sent after this much silence
const SILENCE_MS = 3500;
// Browsers close the mic after ~5-10 s without speech; reopen it this many times in a row (about a minute)
const MAX_RESTARTS = 8;
// Recognition errors that will not fix themselves, shown to the learner
export type MicProblem = "" | "blocked" | "nomic" | "network";
const MIC_ERRORS: Record<string, MicProblem> = {
  "not-allowed": "blocked", "service-not-allowed": "blocked",
  "audio-capture": "nomic", network: "network", "language-not-supported": "network",
};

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
export function speakable(md: string) {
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

// ---------------------------------------------------------------- choosing a good voice
// Browsers list many voices; the old offline ones (Windows David / Zira, eSpeak) sound robotic. Edge's
// "Natural" voices, Chrome's "Google" voices and Safari's "Enhanced" / "Premium" voices sound human, but
// they load a moment after the page, so wait for the list instead of taking the first voice offered.
const PICK_KEY = "beetcode:tts-voice";

function voiceScore(v: SpeechSynthesisVoice, region: string) {
  const name = v.name.toLowerCase();
  let s = 0;
  if (name.includes("natural") || name.includes("neural")) s += 100;
  if (name.includes("premium") || name.includes("enhanced")) s += 70;
  if (name.includes("google")) s += 50;
  if (name.includes("online")) s += 30;
  if (!v.localService) s += 10;
  if (v.lang.replace("_", "-").toLowerCase() === region) s += 20;
  if (/espeak|compact|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids/.test(name)) s -= 200;
  return s;
}

let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  // Edge adds its online Natural voices after the first list, so give them a moment even when the list is not empty
  if (now.some((v) => /natural|google/i.test(v.name))) return Promise.resolve(now);
  voicesReady ??= new Promise((resolve) => {
    const done = () => { synth.removeEventListener("voiceschanged", done); resolve(synth.getVoices()); };
    synth.addEventListener("voiceschanged", done);
    setTimeout(done, 1500);
  });
  return voicesReady.then(() => synth.getVoices());
}

// Voices for the page language, best sounding first
function rankedVoices(all: SpeechSynthesisVoice[], locale: string) {
  const lang = locale === "fr" ? "fr" : "en";
  const region = locale === "fr" ? "fr-fr" : "en-us";
  return all
    .filter((v) => v.lang.toLowerCase().startsWith(lang))
    .sort((a, b) => voiceScore(b, region) - voiceScore(a, region));
}

export function useVoice({ locale, storageKey, draft, setDraft, onSend }: {
  locale: string; storageKey: string;
  draft: string; setDraft: (text: string) => void;
  onSend: (text: string) => void;
}) {
  const [voice, setVoice] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [micProblem, setMicProblem] = useState<MicProblem>("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [picked, setPicked] = useState(""); // voiceURI the learner chose, "" = best available
  const voiceRef = useRef(false);
  const pickedRef = useRef("");
  const speakToken = useRef(0);
  const recognition = useRef<Recognition | null>(null);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heard = useRef("");
  const wantListen = useRef(false); // the learner (or voice mode) wants the mic on
  const restarts = useRef(0);
  // Speech callbacks outlive the render that created them, so they read these through refs
  const latest = useRef({ draft, setDraft, onSend });
  latest.current = { draft, setDraft, onSend };

  useEffect(() => {
    setCanListen(!!recognitionClass());
    try {
      const on = localStorage.getItem(storageKey) === "1";
      setVoice(on);
      voiceRef.current = on;
      const saved = localStorage.getItem(PICK_KEY) ?? "";
      setPicked(saved);
      pickedRef.current = saved;
    } catch {}
    let alive = true;
    const refresh = () => loadVoices().then((all) => { if (alive) setVoices(rankedVoices(all, locale)); });
    refresh();
    const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
    synth?.addEventListener("voiceschanged", refresh);
    return () => {
      alive = false;
      wantListen.current = false;
      synth?.removeEventListener("voiceschanged", refresh);
      recognition.current?.abort();
      if (silence.current) clearTimeout(silence.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [storageKey, locale]);

  const sttLang = locale === "fr" ? "fr-FR" : "en-US";

  function stopSpeaking() {
    speakToken.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  }

  function stopListening(sendIt: boolean) {
    wantListen.current = false;
    if (silence.current) clearTimeout(silence.current);
    silence.current = null;
    const rec = recognition.current;
    recognition.current = null;
    if (rec) rec.stop();
    setListening(false);
    const text = heard.current.trim();
    heard.current = "";
    if (sendIt && text) latest.current.onSend(text);
  }

  function startListening() {
    if (!recognitionClass() || recognition.current) return;
    stopSpeaking();
    setMicProblem("");
    wantListen.current = true;
    restarts.current = 0;
    begin(latest.current.draft.trim());
  }

  // One recognition session. Browsers end a session on their own after some silence (or ~a minute of
  // speech), so while the learner still wants the mic on, a new session picks up where this one stopped.
  function begin(before: string) {
    const Rec = recognitionClass();
    if (!Rec) return;
    const rec = new Rec();
    rec.lang = sttLang;
    rec.continuous = true;
    rec.interimResults = true;
    heard.current = before;
    let saidSomething = false;
    rec.onresult = (e) => {
      let said = "";
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      const text = [before, said.trim()].filter(Boolean).join(" ");
      heard.current = text;
      saidSomething = saidSomething || !!said.trim();
      restarts.current = 0;
      latest.current.setDraft(text);
      if (voiceRef.current) {
        if (silence.current) clearTimeout(silence.current);
        silence.current = setTimeout(() => stopListening(true), SILENCE_MS);
      }
    };
    rec.onerror = (e) => {
      const problem = MIC_ERRORS[e.error];
      if (problem) {
        setMicProblem(problem);
        wantListen.current = false;
      }
      // "no-speech" and "aborted" are normal: onend restarts the session if the mic should stay on
    };
    rec.onend = () => {
      if (recognition.current !== rec) return; // stopped on purpose
      recognition.current = null;
      // Voice mode: the learner spoke and the browser closed the session before the silence timer, so send now
      if (voiceRef.current && saidSomething) return stopListening(true);
      if (wantListen.current && restarts.current < MAX_RESTARTS) {
        restarts.current++;
        setTimeout(() => {
          if (wantListen.current && !recognition.current) begin(heard.current.trim());
        }, 250);
        return;
      }
      wantListen.current = false;
      setListening(false);
    };
    recognition.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recognition.current = null;
      wantListen.current = false;
      setListening(false);
    }
  }

  // Read a reply aloud. index marks which message is playing; thenListen opens the mic afterwards in voice mode.
  function speak(text: string, index: number, thenListen: boolean) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (recognition.current) stopListening(false);
    const synth = window.speechSynthesis;
    synth.cancel();
    const parts = chunks(speakable(text));
    if (!parts.length) return;
    setSpeaking(index);
    const token = ++speakToken.current;
    // Wait for the full voice list, so the first reply does not fall back to a robotic default voice
    loadVoices().then((all) => {
      if (token !== speakToken.current) return; // stopped or replaced meanwhile
      const ranked = rankedVoices(all, locale);
      const chosen = ranked.find((x) => x.voiceURI === pickedRef.current) ?? ranked[0];
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = chosen?.lang ?? sttLang;
        if (chosen) u.voice = chosen;
        if (i === parts.length - 1) {
          u.onend = () => {
            if (token !== speakToken.current) return;
            setSpeaking(null);
            if (thenListen && voiceRef.current) startListening();
          };
        }
        synth.speak(u);
      });
    });
  }

  // Choose a voice ("" = best available) and play a short sample in it
  function pickVoice(uri: string) {
    setPicked(uri);
    pickedRef.current = uri;
    try { localStorage.setItem(PICK_KEY, uri); } catch {}
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    speakToken.current++;
    setSpeaking(null);
    const chosen = voices.find((x) => x.voiceURI === uri) ?? voices[0];
    const u = new SpeechSynthesisUtterance(locale === "fr" ? "Bonjour, voici ma voix." : "Hi, this is how I sound.");
    if (chosen) { u.voice = chosen; u.lang = chosen.lang; }
    synth.speak(u);
  }

  function toggleVoice() {
    const on = !voiceRef.current;
    setVoice(on);
    voiceRef.current = on;
    try { localStorage.setItem(storageKey, on ? "1" : "0"); } catch {}
    if (!on) {
      stopSpeaking();
      stopListening(false);
    } else {
      startListening(); // hands-free: turning voice on opens the mic (and asks for permission the first time)
    }
  }

  // Stop everything before a typed send, so a pending voice send does not fire twice
  function reset() {
    stopSpeaking();
    stopListening(false);
  }

  return {
    voice, voiceRef, canListen, listening, speaking, micProblem, voices, picked,
    speak, stopSpeaking, startListening, stopListening, toggleVoice, reset, pickVoice,
  };
}
