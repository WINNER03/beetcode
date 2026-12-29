"use client";

// The brain of the in-editor mentor on the browser side. It watches the Monaco editor, runs the local
// checks, asks /api/mentor at the right moments (a pause after typing, a question, a hint, a finished
// run), drops answers that refer to code the learner has since changed, speaks the mentor's words and
// saves the lesson (locally, and in Supabase for signed-in users).
import { useEffect, useRef, useState, type RefObject } from "react";
import type { editor as MonacoEditor } from "monaco-editor";
import type { Monaco } from "@monaco-editor/react";
import { createClient } from "@/lib/supabase/client";
import { useVoice } from "@/lib/useVoice";
import { lineDiff, localDiagnostics, looksUnfinished, normalizeCode, reanchor, type Anchored } from "./analyze";
import { parseBreakdown } from "./parse";
import { MENTOR_MODES, MENTOR_PHASES, STEP_MODES, type Annotation, type Breakdown, type MentorMode, type MentorPhase, type MentorReply, type MentorStep, type MentorTrigger, type MentorTurn } from "./types";

export const MARKER_OWNER = "beet-mentor";
export type EditorHandle = { editor: MonacoEditor.IStandaloneCodeEditor; monaco: Monaco };

// The learner has stopped typing for this long: time to look at the code
const PAUSE_MS = { guided: 2500, walkthrough: 2500, debug: 4000 };
// ...or longer when the code is clearly mid-statement, so the mentor never interrupts a half-written line
const UNFINISHED_MS = 6500;
const LOCAL_CHECK_MS = 700;
const REMOTE_SAVE_MS = 2500;
export const INTERVIEW_HINTS = 3;

type Session = {
  started: boolean;
  phase: MentorPhase;
  steps: MentorStep[];
  history: MentorTurn[];
  hintsUsed: number;
  say: string; // the mentor's latest words, shown in the card
  breakdown: Breakdown | null; // the solution explained in words before coding
  savedAt: number;
};
const EMPTY: Session = { started: false, phase: "plan", steps: [], history: [], hintsUsed: 0, say: "", breakdown: null, savedAt: 0 };

const sessionKey = (problemId: number, language: string) => `beetcode:mentor:${problemId}:${language}`;
const MODE_KEY = "beetcode:mentor-mode";
const ON_KEY = "beetcode:mentor-on";
const MUTE_KEY = "beetcode:mentor-mute";
const MIN_KEY = "beetcode:mentor-min";

export const annotationKey = (a: Annotation) => `${a.source}:${a.line}:${a.message}`;

function validSession(v: unknown): Session | null {
  if (!v || typeof v !== "object") return null;
  const s = v as Partial<Session>;
  if (!Array.isArray(s.steps) || !Array.isArray(s.history)) return null;
  return {
    started: s.started === true,
    phase: MENTOR_PHASES.includes(s.phase as MentorPhase) ? (s.phase as MentorPhase) : "plan",
    steps: s.steps.filter((x) => x && typeof x.n === "number" && typeof x.instruction === "string").slice(0, 20),
    history: s.history.filter((x) => x && typeof x.text === "string").slice(-12),
    hintsUsed: typeof s.hintsUsed === "number" ? s.hintsUsed : 0,
    say: typeof s.say === "string" ? s.say : "",
    breakdown: parseBreakdown(s.breakdown),
    savedAt: typeof s.savedAt === "number" ? s.savedAt : 0,
  };
}

export function useMentor(opts: {
  problemId: number; language: string; signedIn: boolean; locale: string;
  editor: RefObject<EditorHandle | null>; code: string; runEvent: number;
  getTests: () => string | null;
}) {
  const { problemId, language, signedIn, locale, code } = opts;
  const supabase = useRef(createClient()).current;

  const [enabled, setEnabledState] = useState(true);
  const [mode, setModeState] = useState<MentorMode>("guided");
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  // Minimized: the cards leave the code and the mentor shrinks to a small pill in the editor's corner
  const [minimized, setMinimizedState] = useState(false);
  const [session, setSession] = useState<Session>(EMPTY);
  const [local, setLocal] = useState<Annotation[]>([]);
  const [ai, setAi] = useState<Anchored[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [busy, setBusy] = useState<MentorTrigger | null>(null);
  const [error, setError] = useState("");
  const [mock, setMock] = useState(false);
  const [draft, setDraft] = useState("");
  const [askOpen, setAskOpen] = useState(false);
  // The breakdown card shows on its own until coding starts; after that, only when the learner reopens it
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const voice = useVoice({ locale, storageKey: "beetcode:mentor-voice", draft, setDraft, onSend: (text) => fns.current.ask(text) });

  const inflight = useRef<{ ctrl: AbortController; trigger: MentorTrigger } | null>(null);
  const lastSent = useRef({ code: "", norm: "" });
  const speakIndex = useRef(0);
  const loadedAt = useRef(0);
  const userId = useRef<string | null>(null);
  // Async callbacks read the newest state through this ref
  const S = useRef({ enabled, mode, muted, paused, session, language, problemId, signedIn, locale });
  S.current = { enabled, mode, muted, paused, session, language, problemId, signedIn, locale };

  // ---------------------------------------------------------------- preferences
  useEffect(() => {
    try {
      const m = localStorage.getItem(MODE_KEY) as MentorMode | null;
      if (m && MENTOR_MODES.includes(m)) setModeState(m);
      setEnabledState(localStorage.getItem(ON_KEY) !== "0");
      setMuted(localStorage.getItem(MUTE_KEY) === "1");
      setMinimizedState(localStorage.getItem(MIN_KEY) === "1");
    } catch {}
  }, []);

  // ---------------------------------------------------------------- load / save the lesson
  useEffect(() => {
    inflight.current?.ctrl.abort();
    inflight.current = null;
    setBusy(null);
    let saved = EMPTY;
    try { saved = validSession(JSON.parse(localStorage.getItem(sessionKey(problemId, language)) ?? "null")) ?? EMPTY; } catch {}
    loadedAt.current = saved.savedAt;
    setSession(saved);
    setAi([]);
    setDismissed([]);
    setBreakdownOpen(false);
    lastSent.current = { code: "", norm: "" };
    if (!signedIn) return;
    let alive = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || !alive) return;
      userId.current = user.id;
      supabase.from("mentor_sessions").select("state").eq("problem_id", problemId).eq("language", language).maybeSingle()
        .then(({ data }) => {
          const remote = validSession(data?.state);
          if (alive && remote && remote.savedAt > saved.savedAt) {
            loadedAt.current = remote.savedAt;
            setSession(remote);
          }
        }, () => {});
    });
    return () => { alive = false; };
  }, [problemId, language, signedIn, supabase]);

  useEffect(() => {
    if (!session.savedAt || session.savedAt === loadedAt.current) return;
    try { localStorage.setItem(sessionKey(problemId, language), JSON.stringify(session)); } catch {}
    if (!signedIn) return;
    const t = setTimeout(() => {
      if (!userId.current) return;
      supabase.from("mentor_sessions").upsert({
        user_id: userId.current, problem_id: problemId, language, state: session, updated_at: new Date().toISOString(),
      }).then(() => {}, () => {});
    }, REMOTE_SAVE_MS);
    return () => clearTimeout(t);
  }, [session, problemId, language, signedIn, supabase]);

  // ---------------------------------------------------------------- talking to the mentor
  async function request(trigger: MentorTrigger, question = "", override: Partial<Session> & { mode?: MentorMode } = {}) {
    const ed = opts.editor.current;
    const model = ed?.editor.getModel();
    if (!ed || !model) return;
    if (!S.current.signedIn) { setError("sign_in"); return; }
    const userTriggered = trigger !== "pause";
    // A pause never cancels a question or a hint already on its way; a learner action cancels anything older
    if (inflight.current) {
      if (!userTriggered) return;
      inflight.current.ctrl.abort();
    }
    const lang = S.current.language;
    const m = override.mode ?? S.current.mode;
    const s = { ...S.current.session, ...override };
    const text = model.getValue();
    const version = model.getVersionId();
    const pos = ed.editor.getPosition();
    const sel = ed.editor.getSelection();
    const markers = ed.monaco.editor.getModelMarkers({ resource: model.uri })
      .filter((x: MonacoEditor.IMarker) => x.owner !== MARKER_OWNER)
      .map((x: MonacoEditor.IMarker) => ({ line: x.startLineNumber, severity: (x.severity >= 8 ? "error" : x.severity >= 4 ? "warning" : "info") as Annotation["severity"], message: x.message }));
    const diagnostics = [...localDiagnostics(text, lang).map((d) => ({ line: d.line, severity: d.severity, message: d.message })), ...markers].slice(0, 15);

    const body = {
      problemId: S.current.problemId, language: lang, mode: m, trigger, version, code: text,
      cursor: pos ? { line: pos.lineNumber, column: pos.column } : null,
      selection: sel && !sel.isEmpty() ? model.getValueInRange(sel) : "",
      recentChanges: lineDiff(lastSent.current.code, text),
      diagnostics, tests: opts.getTests(), question, phase: s.phase,
      steps: s.steps.map(({ n, instruction, line, done }) => ({ n, instruction, line, done })),
      plan: s.breakdown?.steps ?? [],
      history: s.history, hintsUsed: s.hintsUsed, locale: S.current.locale,
    };
    const ctrl = new AbortController();
    inflight.current = { ctrl, trigger };
    setBusy(trigger);
    setError("");
    lastSent.current = { code: text, norm: normalizeCode(text) };
    try {
      const res = await fetch("/api/mentor", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error((data && data.error) || "model_error");
      apply(data as MentorReply, trigger, text);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(e instanceof Error ? e.message : "model_error");
    } finally {
      if (inflight.current?.ctrl === ctrl) { inflight.current = null; setBusy(null); }
    }
  }

  function apply(reply: MentorReply, trigger: MentorTrigger, sentCode: string) {
    const model = opts.editor.current?.editor.getModel();
    if (!model) return;
    const now = model.getValue();
    const moved = normalizeCode(now) !== normalizeCode(sentCode);
    // An automatic look at code the learner has changed since: outdated, the next pause asks again
    if (moved && trigger === "pause") return;
    setMock(reply.mock);
    setSession((s) => {
      let steps = s.steps.map((st) => (reply.completed.includes(st.n) || reply.verdict === "complete" ? { ...st, done: true } : st));
      if (reply.step) {
        const st = reply.step;
        // A new plan from this step on: drop unfinished later steps, then add or update this one
        steps = steps.filter((x) => x.n < st.n || x.n === st.n || x.done);
        const next: MentorStep = {
          n: st.n, instruction: st.instruction, line: st.line, ghost: st.ghost,
          ...(st.code ? { code: st.code, explain: st.explain } : {}), done: reply.completed.includes(st.n),
        };
        steps = steps.some((x) => x.n === st.n) ? steps.map((x) => (x.n === st.n ? next : x)) : [...steps, next];
        steps.sort((a, b) => a.n - b.n);
      }
      return {
        ...s,
        started: true,
        steps,
        // Reading the breakdown again mid-lesson does not send the learner back to the planning phase
        phase: reply.breakdown && s.steps.length ? s.phase : reply.phase,
        breakdown: reply.breakdown ?? s.breakdown,
        say: reply.say || s.say,
        history: reply.say ? [...s.history, { role: "mentor" as const, text: reply.say }].slice(-12) : s.history,
        savedAt: Date.now(),
      };
    });
    // Annotations point at line numbers: only trust them if the code is still the code they were made for
    if (!moved) {
      const lines = now.split("\n");
      setAi(reply.annotations.map((a) => ({ ...a, anchor: lines[a.line - 1] ?? "" })));
    } else {
      setAi([]);
    }
    if (reply.breakdown) setBreakdownOpen(true);
    // Read aloud without the backticks that mark names as code
    if (reply.say && !S.current.muted && !S.current.paused) voice.speak(reply.say.replace(/`/g, ""), ++speakIndex.current, true);
  }

  function ask(text: string) {
    const q = text.trim();
    if (!q) return;
    voice.stopSpeaking();
    setDraft("");
    const history = [...S.current.session.history, { role: "student" as const, text: q }].slice(-12);
    setSession((s) => ({ ...s, started: true, history, savedAt: Date.now() }));
    request("ask", q, { history });
  }

  function hint() {
    if (S.current.mode === "interview" && S.current.session.hintsUsed >= INTERVIEW_HINTS) return;
    const hintsUsed = S.current.session.hintsUsed + 1;
    setSession((s) => ({ ...s, started: true, hintsUsed, savedAt: Date.now() }));
    request("hint", "", { hintsUsed });
  }

  // Guided lessons begin by breaking the solution down in words; the first coding step comes after
  function start() {
    setSession((s) => ({ ...s, started: true, savedAt: Date.now() }));
    request(STEP_MODES.includes(S.current.mode) ? "breakdown" : "start");
  }

  // Shows the breakdown again, or asks for one the first time
  function showBreakdown() {
    if (S.current.session.breakdown) { setBreakdownOpen(true); return; }
    setSession((s) => ({ ...s, started: true, savedAt: Date.now() }));
    request("breakdown");
  }

  // "Start coding" under the breakdown: close it and get the first step (or skip the breakdown entirely)
  function startCoding() {
    setBreakdownOpen(false);
    voice.stopSpeaking();
    setSession((s) => ({ ...s, started: true, savedAt: Date.now() }));
    if (!S.current.session.steps.some((st) => !st.done)) request("start");
  }

  function resetLesson() {
    inflight.current?.ctrl.abort();
    voice.reset();
    setAi([]);
    setDismissed([]);
    setSession({ ...EMPTY, savedAt: Date.now() });
    setBreakdownOpen(false);
    lastSent.current = { code: "", norm: "" };
  }

  // Replace the annotated lines with the suggested correction, as one undoable edit
  function acceptFix(a: Annotation) {
    const ed = opts.editor.current;
    const model = ed?.editor.getModel();
    if (!ed || !model || !a.fix) return;
    const last = model.getLineCount();
    if (a.fix.line > last) return;
    const end = Math.min(a.fix.endLine, last);
    ed.editor.pushUndoStop();
    ed.editor.executeEdits(MARKER_OWNER, [{
      range: new ed.monaco.Range(a.fix.line, 1, end, model.getLineMaxColumn(end)), text: a.fix.code, forceMoveMarkers: true,
    }]);
    ed.editor.pushUndoStop();
    ed.editor.focus();
    dismiss(a);
  }

  // Line by line mode: put the step's code into the editor (one undoable edit), then have the mentor check it.
  // It fills the step's line when that line is empty, otherwise it goes on a new line just below.
  function insertStep(st: MentorStep, at?: number) {
    const ed = opts.editor.current;
    const model = ed?.editor.getModel();
    if (!ed || !model || !st.code) return;
    // at: where the step's line is now (it moves when lines are added above it)
    const line = Math.min(Math.max(1, at ?? st.line), model.getLineCount());
    const empty = !model.getLineContent(line).trim();
    const range = empty
      ? new ed.monaco.Range(line, 1, line, model.getLineMaxColumn(line))
      : new ed.monaco.Range(line, model.getLineMaxColumn(line), line, model.getLineMaxColumn(line));
    ed.editor.pushUndoStop();
    ed.editor.executeEdits(MARKER_OWNER, [{ range, text: empty ? st.code : `\n${st.code}`, forceMoveMarkers: true }]);
    ed.editor.pushUndoStop();
    const last = (empty ? line : line + 1) + st.code.split("\n").length - 1;
    ed.editor.setPosition({ lineNumber: last, column: model.getLineMaxColumn(last) });
    ed.editor.focus();
    request("check");
  }

  function dismiss(a: Annotation) {
    const k = annotationKey(a);
    setDismissed((d) => (d.includes(k) ? d : [...d, k]));
  }

  const fns = useRef({ request, ask });
  fns.current = { request, ask };

  // ---------------------------------------------------------------- watching the code
  useEffect(() => {
    setAi((prev) => {
      if (!prev.length) return prev;
      const next = reanchor(prev, code);
      return next.length === prev.length && next.every((a, i) => a.line === prev[i].line) ? prev : next;
    });
    const check = setTimeout(() => setLocal(enabled && mode !== "independent" ? localDiagnostics(code, language) : []), LOCAL_CHECK_MS);
    let look: ReturnType<typeof setTimeout> | undefined;
    const watching = enabled && session.started && !paused && (STEP_MODES.includes(mode) || mode === "debug") && session.phase !== "done";
    if (watching) {
      const wait = looksUnfinished(code, language) ? UNFINISHED_MS : PAUSE_MS[mode as keyof typeof PAUSE_MS];
      look = setTimeout(() => {
        if (lastSent.current.norm && normalizeCode(code) === lastSent.current.norm) return; // nothing new
        fns.current.request("pause");
      }, wait);
    }
    return () => { clearTimeout(check); if (look) clearTimeout(look); };
  }, [code, language, enabled, mode, paused, session.started, session.phase]);

  // A run or submit just finished: the mentor reacts to the result
  const seenRun = useRef(opts.runEvent);
  useEffect(() => {
    if (opts.runEvent === seenRun.current) return;
    seenRun.current = opts.runEvent;
    const { enabled: on, session: s, paused: p, mode: m } = S.current;
    if (on && s.started && !p && m !== "independent") fns.current.request("tests");
  }, [opts.runEvent]);

  // ---------------------------------------------------------------- toolbar actions
  function setMode(m: MentorMode) {
    setModeState(m);
    try { localStorage.setItem(MODE_KEY, m); } catch {}
    setAi([]);
    if (m === "independent") voice.stopSpeaking();
    else if (S.current.session.started) request("check", "", { mode: m });
  }
  function setEnabled(on: boolean) {
    setEnabledState(on);
    try { localStorage.setItem(ON_KEY, on ? "1" : "0"); } catch {}
    if (!on) { inflight.current?.ctrl.abort(); voice.reset(); }
  }
  function setMinimized(on: boolean) {
    setMinimizedState(on);
    try { localStorage.setItem(MIN_KEY, on ? "1" : "0"); } catch {}
  }
  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem(MUTE_KEY, next ? "1" : "0"); } catch {}
    if (next) voice.stopSpeaking();
  }
  function togglePause() {
    const next = !paused;
    setPaused(next);
    if (next) { inflight.current?.ctrl.abort(); voice.reset(); }
  }
  // Mic button: interrupts the mentor if it is speaking, then listens hands-free (voice mode)
  function toggleMic() {
    if (voice.speaking !== null) voice.stopSpeaking();
    voice.toggleVoice();
  }

  // What the editor shows: local checks (not in independent mode) and AI annotations, minus the rejected ones
  const annotations = enabled && mode !== "independent"
    ? [...local, ...ai].filter((a) => !dismissed.includes(annotationKey(a)))
    : [];

  return {
    enabled, setEnabled, minimized, setMinimized, mode, setMode, muted, toggleMute, paused, togglePause, toggleMic,
    session, annotations, busy, error, mock, draft, setDraft, askOpen, setAskOpen, voice,
    breakdownOpen, setBreakdownOpen, showBreakdown, startCoding,
    start, ask, hint, insertStep, check: () => request("check"), resetLesson, acceptFix, dismiss,
  };
}

export type Mentor = ReturnType<typeof useMentor>;
