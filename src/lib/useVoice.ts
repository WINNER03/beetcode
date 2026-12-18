"use client";

// Voice for the AI panels (interviewer, tutor), using the browser's own speech APIs:
// speechSynthesis reads replies aloud, and SpeechRecognition (Chrome, Edge, Safari) turns speech into the
// message text. In voice mode a pause after speaking sends the message, and after a reply is read aloud
// the mic listens again, so the conversation runs hands-free.
import { useEffect, useRef, useState } from "react";

// In voice mode the message is sent after this much silence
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

export function useVoice({ locale, storageKey, draft, setDraft, onSend }: {
  locale: string; storageKey: string;
  draft: string; setDraft: (text: string) => void;
  onSend: (text: string) => void;
}) {
  const [voice, setVoice] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [micBlocked, setMicBlocked] = useState(false);
  const voiceRef = useRef(false);
  const recognition = useRef<Recognition | null>(null);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heard = useRef("");
  // Speech callbacks outlive the render that created them, so they read these through refs
  const latest = useRef({ draft, setDraft, onSend });
  latest.current = { draft, setDraft, onSend };

  useEffect(() => {
    setCanListen(!!recognitionClass());
    try {
      const on = localStorage.getItem(storageKey) === "1";
      setVoice(on);
      voiceRef.current = on;
    } catch {}
    return () => {
      recognition.current?.abort();
      if (silence.current) clearTimeout(silence.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [storageKey]);

  const sttLang = locale === "fr" ? "fr-FR" : "en-US";

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  }

  function stopListening(sendIt: boolean) {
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
    const Rec = recognitionClass();
    if (!Rec || recognition.current) return;
    stopSpeaking();
    setMicBlocked(false);
    const rec = new Rec();
    rec.lang = sttLang;
    rec.continuous = true;
    rec.interimResults = true;
    const before = latest.current.draft.trim();
    heard.current = before;
    rec.onresult = (e) => {
      let said = "";
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      const text = [before, said.trim()].filter(Boolean).join(" ");
      heard.current = text;
      latest.current.setDraft(text);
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

  // Read a reply aloud. index marks which message is playing; thenListen opens the mic afterwards in voice mode.
  function speak(text: string, index: number, thenListen: boolean) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (recognition.current) stopListening(false);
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
      u.lang = sttLang;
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

  function toggleVoice() {
    const on = !voiceRef.current;
    setVoice(on);
    voiceRef.current = on;
    try { localStorage.setItem(storageKey, on ? "1" : "0"); } catch {}
    if (!on) {
      stopSpeaking();
      stopListening(false);
    }
  }

  // Stop everything before a typed send, so a pending voice send does not fire twice
  function reset() {
    stopSpeaking();
    stopListening(false);
  }

  return {
    voice, voiceRef, canListen, listening, speaking, micBlocked,
    speak, stopSpeaking, startListening, stopListening, toggleVoice, reset,
  };
}
