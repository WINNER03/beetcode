"use client";

// The AI mentor, drawn inside the Monaco editor itself: no chat window and no side panel.
//  - MentorToolbar sits in the editor's own header (on/off, mode, mic, mute, pause, status).
//  - MentorLayer draws into the editor: step cards between lines (view zones), the current step's
//    highlight and ghost hint, green checkmarks in the gutter for finished steps, squiggles for mistakes
//    with an inline explanation and Accept / Dismiss for a suggested fix, and an inline "ask" field.
// None of it is part of the code: decorations, markers and zones never reach Run or Submit.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { editor as MonacoEditor } from "monaco-editor";
import { useI18n } from "@/lib/i18n/client";
import { INTERVIEW_HINTS, MARKER_OWNER, annotationKey, type EditorHandle, type Mentor } from "@/lib/mentor/useMentor";
import { MENTOR_MODES, STEP_MODES, type Annotation, type Breakdown, type MentorMode } from "@/lib/mentor/types";

const MAX_CARDS = 3;

// ------------------------------------------------------------------ toolbar (in the editor header)

export function MentorToolbar({ m }: { m: Mentor }) {
  const { t } = useI18n();
  const tm = t.mentor;
  const vt = t.interview.voice;
  const v = m.voice;
  const micProblem = v.micProblem === "blocked" ? vt.blocked : v.micProblem === "nomic" ? vt.noMic : v.micProblem === "network" ? vt.noService : "";
  const btn = "flex h-6 items-center justify-center rounded px-1.5 text-xs transition-colors";

  if (!m.enabled) {
    return (
      <button onClick={() => m.setEnabled(true)} className={`${btn} border border-zinc-700 text-zinc-400 hover:border-rose-500/60 hover:text-zinc-100`} title={tm.turnOn}>
        ✦ {tm.name}
      </button>
    );
  }
  return (
    <div className="flex min-w-0 items-center gap-1">
      <button onClick={() => m.setEnabled(false)} className={`${btn} bg-rose-600/90 font-medium text-white hover:bg-rose-500`} title={tm.turnOff}>
        ✦ {tm.name}
      </button>
      <select
        value={m.mode} onChange={(e) => m.setMode(e.target.value as MentorMode)} title={tm.modeHelp[m.mode]}
        className="h-6 rounded border border-zinc-800 bg-zinc-900 px-1 text-xs text-zinc-200"
        aria-label={tm.modeLabel}
      >
        {MENTOR_MODES.map((id) => <option key={id} value={id}>{tm.modes[id]}</option>)}
      </select>
      {v.canListen && (
        <button
          onClick={m.toggleMic} aria-pressed={v.voice} title={v.voice ? tm.micOff : tm.mic} aria-label={v.voice ? tm.micOff : tm.mic}
          className={`${btn} ${v.voice ? "bg-rose-600/20 text-rose-300 ring-1 ring-rose-500" : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"}`}
        >
          {v.listening ? <span className="mr-1 h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" /> : null}🎙
        </button>
      )}
      <button onClick={m.toggleMute} title={m.muted ? tm.unmute : tm.mute} aria-label={m.muted ? tm.unmute : tm.mute} aria-pressed={m.muted}
        className={`${btn} ${m.muted ? "text-zinc-500" : "text-zinc-300"} hover:bg-zinc-800 hover:text-zinc-100`}>
        {m.muted ? "🔇" : "🔊"}
      </button>
      <button onClick={m.togglePause} title={m.paused ? tm.resume : tm.pause} aria-label={m.paused ? tm.resume : tm.pause} aria-pressed={m.paused}
        className={`${btn} ${m.paused ? "bg-amber-500/15 text-amber-300" : "text-zinc-300"} hover:bg-zinc-800 hover:text-zinc-100`}>
        {m.paused ? "▶" : "⏸"}
      </button>
      {m.minimized && <MinimizedChip m={m} />}
      {m.mode === "independent" && (
        <button onClick={() => m.setAskOpen(!m.askOpen)} className={`${btn} text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100`}>{tm.askButton}</button>
      )}
      <span className="ml-1 hidden min-w-0 items-center gap-1.5 truncate text-xs xl:flex" aria-live="polite">
        {micProblem ? <span className="text-red-400">{micProblem}</span>
          : m.paused ? <span className="text-amber-300">{tm.paused}</span>
          : v.speaking !== null ? <>
            <span className="text-rose-300">{tm.speaking}</span>
            <button onClick={v.stopSpeaking} className="text-rose-400 underline">■ {tm.stop}</button>
          </>
          : v.listening ? <span className="text-rose-300">{tm.listening}</span>
          : m.busy ? <span className="flex items-center gap-1 text-zinc-400"><Dot /> {tm.thinking}</span>
          : null}
        {m.mock && <span className="rounded bg-amber-500/15 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300" title={tm.mockTitle}>{tm.mock}</span>}
      </span>
    </div>
  );
}

// While minimized, the current step lives in the editor header (never over the code); click to expand
function MinimizedChip({ m }: { m: Mentor }) {
  const { t } = useI18n();
  const tm = t.mentor;
  const current = m.mode !== "independent" ? m.session.steps.find((s) => !s.done) : undefined;
  const label = current && m.session.started ? `${tm.step(current.n)} · ${tm.line(current.line)}: ${current.instruction.replace(/`/g, "")}` : tm.expand;
  const notes = m.annotations.length;
  return (
    <button
      onClick={() => m.setMinimized(false)} title={current ? `${label}\n\n${tm.expand}` : tm.expand}
      className="flex h-6 min-w-0 max-w-[320px] items-center gap-1 rounded border border-rose-500/40 px-1.5 text-xs text-zinc-200 hover:border-rose-400"
    >
      {m.busy && <Dot />}
      <span className="truncate">{label}</span>
      {notes > 0 && <span className="shrink-0 rounded bg-amber-500/20 px-1 text-[10px] text-amber-300">{tm.notes(notes)}</span>}
      <span className="shrink-0 text-zinc-500">▾</span>
    </button>
  );
}

// Puts the cursor at the end of a line and brings it into view, ready to type
function goToLine(ed: EditorHandle, line: number) {
  const model = ed.editor.getModel();
  if (!model) return;
  const l = Math.min(Math.max(1, line), model.getLineCount());
  ed.editor.setPosition({ lineNumber: l, column: model.getLineMaxColumn(l) });
  ed.editor.revealLineInCenterIfOutsideViewport(l);
  ed.editor.focus();
}

// Mentor text with names in backticks: those parts are shown as code ("Declare a variable `i`")
function Rich({ text }: { text: string }) {
  const parts = text.split("`");
  if (parts.length < 3) return <>{text}</>;
  return <>{parts.map((p, i) => (i % 2 === 1 && i < parts.length - 1
    ? <code key={i} className="rounded bg-zinc-800 px-1 font-mono text-[0.92em] text-rose-200">{p}</code>
    : <span key={i}>{p}</span>))}</>;
}

function Dot() {
  return <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-rose-400 border-t-transparent" />;
}

// ------------------------------------------------------------------ a card between two lines of code

let zoneSeq = 0;

// Reserves space under afterLine with a view zone, and draws the card over that space with an overlay
// widget (view zones themselves do not take clicks or typing well). The card follows scrolling.
function EditorZone({ ed, afterLine, children }: { ed: EditorHandle; afterLine: number; children: ReactNode }) {
  const [box] = useState(() => {
    if (typeof document === "undefined") return null;
    const wrap = document.createElement("div"); // Monaco positions this one; it stays at the top left
    const card = document.createElement("div"); // ...and this one is moved to the zone's place
    card.style.position = "absolute";
    card.style.zIndex = "5";
    wrap.appendChild(card);
    return { wrap, card, id: `beet-mentor-zone-${++zoneSeq}` };
  });

  useEffect(() => {
    if (!box) return;
    const { editor } = ed;
    const { wrap, card } = box;
    const zone: MonacoEditor.IViewZone = {
      afterLineNumber: afterLine,
      heightInPx: Math.max(card.offsetHeight, 36) + 8,
      domNode: document.createElement("div"),
      suppressMouseDown: true,
      onDomNodeTop: (top) => { card.style.top = `${top + 4}px`; },
    };
    let zoneId = "";
    editor.changeViewZones((acc) => { zoneId = acc.addZone(zone); });
    const widget: MonacoEditor.IOverlayWidget = { getId: () => box.id, getDomNode: () => wrap, getPosition: () => null };
    editor.addOverlayWidget(widget);

    const layout = () => {
      const li = editor.getLayoutInfo();
      card.style.left = `${li.contentLeft + 4}px`;
      card.style.width = `${Math.max(220, li.contentWidth - li.verticalScrollbarWidth - 28)}px`;
    };
    const fit = () => {
      const h = card.offsetHeight + 8;
      if (Math.abs(h - (zone.heightInPx ?? 0)) > 1) {
        zone.heightInPx = h;
        editor.changeViewZones((acc) => acc.layoutZone(zoneId));
      }
    };
    // Hide the card while its zone is scrolled out of view (Monaco stops updating its position then)
    const visible = () => {
      const show = editor.getVisibleRanges().some((r) => afterLine >= r.startLineNumber - 1 && afterLine <= r.endLineNumber);
      card.style.visibility = show ? "visible" : "hidden";
    };
    // The mouse wheel over a card still scrolls the code
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("textarea")) return;
      e.preventDefault();
      editor.setScrollTop(editor.getScrollTop() + e.deltaY);
    };
    layout();
    visible();
    const ro = new ResizeObserver(fit);
    ro.observe(card);
    card.addEventListener("wheel", wheel, { passive: false });
    const subs = [editor.onDidLayoutChange(layout), editor.onDidScrollChange(visible)];
    return () => {
      ro.disconnect();
      card.removeEventListener("wheel", wheel);
      subs.forEach((s) => s.dispose());
      editor.removeOverlayWidget(widget);
      editor.changeViewZones((acc) => acc.removeZone(zoneId));
    };
  }, [ed, afterLine, box]);

  return box ? createPortal(children, box.card) : null;
}

// ------------------------------------------------------------------ the layer drawn into the editor

export function MentorLayer({ m, ed, code, signedIn, slug, onRun, onSubmit }: {
  m: Mentor; ed: EditorHandle | null; code: string; signedIn: boolean; slug: string;
  onRun: () => void; onSubmit: () => void;
}) {
  const { t } = useI18n();
  const tm = t.mentor;
  const [cursorLine, setCursorLine] = useState(1);
  // The line where the current step's code goes, following the code as lines are added or removed above it
  const [stepLine, setStepLine] = useState(0);
  const stepDecos = useRef<MonacoEditor.IEditorDecorationsCollection | null>(null);
  const ghostDecos = useRef<MonacoEditor.IEditorDecorationsCollection | null>(null);

  const { session, mode, enabled } = m;
  const current = enabled && mode !== "independent" ? session.steps.find((s) => !s.done) ?? null : null;
  const doneSteps = enabled ? session.steps.filter((s) => s.done) : [];
  const lineCount = code.split("\n").length;
  const clamp = (n: number) => Math.min(lineCount, Math.max(1, n));

  useEffect(() => {
    if (!ed) return;
    const sub = ed.editor.onDidChangeCursorPosition((e) => setCursorLine(e.position.lineNumber));
    return () => sub.dispose();
  }, [ed]);

  // Squiggles for every annotation (local checks and the mentor's), with the explanation on hover
  useEffect(() => {
    const model = ed?.editor.getModel();
    if (!ed || !model) return;
    const sev = ed.monaco.MarkerSeverity;
    const count = model.getLineCount();
    ed.monaco.editor.setModelMarkers(model, MARKER_OWNER, m.annotations.filter((a) => a.line <= count).map((a) => ({
      startLineNumber: a.line, endLineNumber: a.line,
      startColumn: model.getLineFirstNonWhitespaceColumn(a.line) || 1, endColumn: model.getLineMaxColumn(a.line),
      message: `${tm.name}: ${a.message}`,
      severity: a.severity === "error" ? sev.Error : a.severity === "warning" ? sev.Warning : sev.Info,
    })));
  }, [ed, m.annotations, tm.name]);
  useEffect(() => () => {
    const model = ed?.editor.getModel();
    if (ed && model) ed.monaco.editor.setModelMarkers(model, MARKER_OWNER, []);
  }, [ed]);

  // The current step's line is highlighted, and finished steps get a green check in the gutter.
  // Rebuilt only when the steps change: in between, Monaco moves the decorations with the code.
  const stepKey = JSON.stringify([current?.n, current?.line, doneSteps.map((s) => [s.n, s.line])]);
  useEffect(() => {
    if (!ed) return;
    const model = ed.editor.getModel();
    if (!model) return;
    stepDecos.current ??= ed.editor.createDecorationsCollection();
    const count = model.getLineCount();
    const at = (n: number) => Math.min(count, Math.max(1, n));
    const decos: MonacoEditor.IModelDeltaDecoration[] = doneSteps.map((s) => ({
      range: new ed.monaco.Range(at(s.line), 1, at(s.line), 1),
      options: {
        glyphMarginClassName: "beet-mentor-check", glyphMarginHoverMessage: { value: `✓ ${tm.step(s.n)}: ${s.instruction}` },
        // Stay on one line when a line is inserted right before it
        stickiness: ed.monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      },
    }));
    if (current) {
      decos.push({
        range: new ed.monaco.Range(at(current.line), 1, at(current.line), 1),
        options: {
          isWholeLine: true, className: "beet-mentor-line", glyphMarginClassName: "beet-mentor-arrow",
          glyphMarginHoverMessage: { value: `${tm.step(current.n)}: ${current.instruction}` },
          stickiness: ed.monaco.editor.TrackedRangeStickiness.AlwaysGrowsWhenTypingAtEdges,
        },
      });
    }
    stepDecos.current.set(decos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed, stepKey]);
  useEffect(() => () => { stepDecos.current?.clear(); ghostDecos.current?.clear(); }, [ed]);

  // Ghost hint: faint words at the end of the step's line while that line is still empty
  useEffect(() => {
    if (!ed) return;
    const model = ed.editor.getModel();
    if (!model) return;
    ghostDecos.current ??= ed.editor.createDecorationsCollection();
    // The current step's decoration is the last one in the collection, and Monaco keeps it on the right line
    const ranges = stepDecos.current?.getRanges() ?? [];
    const tracked = ranges.length ? ranges[ranges.length - 1].startLineNumber : 0;
    const line = current ? Math.min(model.getLineCount(), tracked || current.line) : 0;
    setStepLine(line);
    if (!current?.ghost || !line || model.getLineContent(line).trim()) return ghostDecos.current.clear();
    const col = model.getLineMaxColumn(line);
    ghostDecos.current.set([{
      range: new ed.monaco.Range(line, col, line, col),
      options: { showIfCollapsed: true, after: { content: `  ${current.ghost}`, inlineClassName: "beet-mentor-ghost" } },
    }]);
  }, [ed, code, current]);

  if (!ed || !enabled) return null;

  // Minimized: no cards in the code at all; the toolbar shows the current step instead
  if (m.minimized) return null;

  const cards: ReactNode[] = [];

  // Welcome card at the top until the lesson starts
  if (!session.started && mode !== "independent") {
    cards.push(
      <EditorZone key="start" ed={ed} afterLine={0}>
        <Card tone="rose">
          <p className="font-medium text-zinc-100">✦ {tm.welcomeTitle[mode]}</p>
          <p className="mt-0.5 text-zinc-400">{tm.modeHelp[mode]}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {signedIn ? (
              <button onClick={m.start} disabled={!!m.busy} className="rounded-md bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-500 disabled:opacity-50">
                {m.busy ? tm.thinking : tm.start[mode]}
              </button>
            ) : (
              <Link href={`/login?next=/problems/${slug}`} className="rounded-md bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-500">{tm.signIn}</Link>
            )}
            {signedIn && STEP_MODES.includes(mode) && (
              <button onClick={m.startCoding} disabled={!!m.busy} className="text-zinc-400 hover:text-zinc-100 disabled:opacity-50">{tm.skipBreakdown}</button>
            )}
            <button onClick={() => m.setEnabled(false)} className="text-zinc-500 hover:text-zinc-200">{tm.hide}</button>
          </div>
        </Card>
      </EditorZone>,
    );
  }

  // Before coding: the solution broken down in words, at the top of the editor. It stays until the learner
  // starts coding, and can be reopened later from the step card.
  const unfinished = session.steps.some((st) => !st.done);
  const planning = session.started && STEP_MODES.includes(mode) && !session.steps.length && session.phase === "plan";
  if (session.breakdown && (m.breakdownOpen || (planning && m.busy !== "start"))) {
    cards.push(
      <EditorZone key="breakdown" ed={ed} afterLine={0}>
        <BreakdownCard
          b={session.breakdown} m={m}
          primary={unfinished && current ? tm.backToStep(current.n) : tm.startCoding}
          onPrimary={unfinished ? () => m.setBreakdownOpen(false) : m.startCoding}
        />
      </EditorZone>,
    );
  } else if (planning && !session.breakdown && m.busy !== "start") {
    // Waiting for the breakdown, or it failed: say so, and let the learner retry or skip it
    cards.push(
      <EditorZone key="breakdown-wait" ed={ed} afterLine={0}>
        <Card tone="rose">
          <p className="flex items-center gap-1.5 font-medium text-zinc-100">
            {m.busy ? <><Dot /> {tm.breakdownLoading}</> : <>✦ {tm.breakdownTitle}</>}
          </p>
          {!m.busy && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <PhaseButton onClick={m.showBreakdown}>{tm.breakdownGet}</PhaseButton>
              <button onClick={m.startCoding} className="text-zinc-400 hover:text-zinc-100">{tm.skipBreakdown}</button>
            </div>
          )}
          {m.error && <p className="mt-1 text-[11.5px] text-red-400">{(tm.errors as Record<string, string>)[m.error] ?? tm.errors.default}</p>}
        </Card>
      </EditorZone>,
    );
  }

  // The current step, just above the line where its code goes
  const coding = session.phase === "plan" || session.phase === "coding";
  if (session.started && current && coding) {
    const said = session.say && session.say !== current.instruction ? session.say : "";
    cards.push(
      <EditorZone key={`step-${current.n}`} ed={ed} afterLine={(stepLine || clamp(current.line)) - 1}>
        <Card tone="rose">
          <div className="flex items-start gap-2">
            <span className="mt-px shrink-0 rounded bg-rose-600/20 px-1.5 text-[11px] font-semibold text-rose-300">{tm.step(current.n)}</span>
            <button
              onClick={() => goToLine(ed, stepLine || clamp(current.line))} title={tm.goToLine}
              className="mt-px shrink-0 rounded border border-rose-500/40 px-1.5 font-mono text-[11px] font-semibold text-rose-200 hover:bg-rose-600/20"
            >
              {tm.line(stepLine || clamp(current.line))}
            </button>
            <p className="min-w-0 flex-1 text-zinc-100"><Rich text={current.instruction} /></p>
            {m.busy && <span className="mt-0.5 shrink-0" title={tm.thinking}><Dot /></span>}
            {doneSteps.length > 0 && <span className="shrink-0 text-[11px] text-emerald-400">✓ {tm.stepsDone(doneSteps.length)}</span>}
            <MinimizeButton m={m} />
          </div>
          {current.code && (
            // Line by line mode: the code for this step, then what it does
            <div className="mt-1.5">
              <pre className="overflow-x-auto rounded bg-zinc-950 px-2 py-1 font-mono text-[12.5px] leading-snug text-emerald-300">{current.code}</pre>
              {current.explain && <p className="mt-1 text-zinc-300"><span className="font-semibold text-rose-300">{tm.whatItDoes} </span><Rich text={current.explain} /></p>}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <PhaseButton onClick={() => m.insertStep(current, stepLine || undefined)}>↵ {tm.insertCode}</PhaseButton>
                <span className="text-[11.5px] text-zinc-500">{tm.orTypeIt}</span>
              </div>
            </div>
          )}
          {said && said !== current.explain && <p className="mt-1 text-zinc-400"><Rich text={said} /></p>}
          <CardActions m={m} />
        </Card>
      </EditorZone>,
    );
  } else if (!planning && (session.started || (mode === "independent" && m.askOpen))) {
    // No step to show (other modes, or the wrap-up phases): one coaching card under the code
    if (mode !== "independent" || m.askOpen) {
      cards.push(
        <EditorZone key="coach" ed={ed} afterLine={lineCount}>
          <Card tone={session.phase === "done" ? "green" : "rose"}>
            <div className="flex items-start gap-2">
              <span className="mt-px shrink-0 rounded bg-zinc-800 px-1.5 text-[11px] font-semibold text-zinc-300">{tm.modes[mode]} · {tm.phases[session.phase]}</span>
              <p className="min-w-0 flex-1 text-zinc-100">{session.say || tm.idle[mode]}</p>
              {m.busy && <span className="mt-0.5 shrink-0" title={tm.thinking}><Dot /></span>}
              {mode === "independent"
                ? <button onClick={() => m.setAskOpen(false)} className="text-zinc-500 hover:text-zinc-200" aria-label={tm.close}>×</button>
                : <MinimizeButton m={m} />}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {session.phase === "testing" && <PhaseButton onClick={onRun}>▶ {tm.runTests}</PhaseButton>}
              {(session.phase === "submit" || session.phase === "optimize") && <PhaseButton onClick={onSubmit}>⇪ {tm.submit}</PhaseButton>}
              {session.phase === "done" && <PhaseButton onClick={m.resetLesson}>↺ {tm.restart}</PhaseButton>}
            </div>
            <CardActions m={m} />
          </Card>
        </EditorZone>,
      );
    }
  }

  // Explanations under lines with mistakes. Local checks on the line being typed wait until the learner
  // leaves that line, so the mentor never complains about a half-written statement.
  const explained = m.annotations
    .filter((a) => a.line <= lineCount)
    .filter((a) => a.source === "ai" || (a.line !== cursorLine && (STEP_MODES.includes(mode) || mode === "debug")))
    .slice(0, MAX_CARDS);
  for (const a of explained) {
    cards.push(
      <EditorZone key={`note-${annotationKey(a)}`} ed={ed} afterLine={a.line}>
        <AnnotationCard a={a} code={code} onAccept={() => m.acceptFix(a)} onDismiss={() => m.dismiss(a)} />
      </EditorZone>,
    );
  }

  return <>{cards}</>;
}

function Card({ tone, children }: { tone: "rose" | "green" | "red" | "amber"; children: ReactNode }) {
  const border = { rose: "border-rose-500/40", green: "border-emerald-500/50", red: "border-red-500/50", amber: "border-amber-500/50" }[tone];
  return (
    <div className={`beet-mentor-card rounded-md border ${border} bg-zinc-900/95 px-3 py-2 font-sans text-[12.5px] leading-snug shadow-lg shadow-black/30 backdrop-blur`}>
      {children}
    </div>
  );
}

function PhaseButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <button onClick={onClick} className="rounded-md bg-rose-600 px-2.5 py-0.5 text-xs font-medium text-white hover:bg-rose-500">{children}</button>;
}

// One compact row of actions. The question field only opens when asked for (or while the mic is
// listening), so the card stays small and covers as little code as possible.
function CardActions({ m, askOnly = false }: { m: Mentor; askOnly?: boolean }) {
  const { t } = useI18n();
  const tm = t.mentor;
  const [open, setOpen] = useState(false);
  const left = INTERVIEW_HINTS - m.session.hintsUsed;
  const errorText = m.error ? (tm.errors as Record<string, string>)[m.error] ?? tm.errors.default : "";
  const showField = open || !!m.draft || m.voice.listening;
  const small = "rounded border border-zinc-700 px-2 py-0.5 text-[12px] text-zinc-300 hover:border-rose-500 hover:text-rose-200 disabled:opacity-40";
  return (
    <div className="mt-1.5">
      {showField ? (
        <form onSubmit={(e) => { e.preventDefault(); m.ask(m.draft); setOpen(false); }} className="flex items-center gap-1.5">
          <input
            autoFocus value={m.draft} onChange={(e) => m.setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") { m.setDraft(""); setOpen(false); } }}
            placeholder={m.voice.listening ? tm.listening : tm.askPlaceholder}
            className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[12.5px] text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-rose-500"
            aria-label={tm.askPlaceholder}
          />
          <button type="submit" disabled={!m.draft.trim() || !!m.busy} className={small}>{tm.send}</button>
          <button type="button" onClick={() => { m.setDraft(""); setOpen(false); }} className="px-1 text-zinc-500 hover:text-zinc-200" aria-label={tm.close}>×</button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setOpen(true)} className={small}>{tm.askButton}</button>
          {!askOnly && (STEP_MODES.includes(m.mode) || m.mode === "independent") && (
            <button type="button" onClick={m.showBreakdown} disabled={!!m.busy} title={tm.breakdownTitle} className={small}>{tm.breakdownButton}</button>
          )}
          {!askOnly && m.mode !== "independent" && (
            <button type="button" onClick={m.hint} disabled={!!m.busy || (m.mode === "interview" && left <= 0)} className={small}>
              {m.mode === "interview" ? tm.hintsLeft(Math.max(0, left)) : tm.hint}
            </button>
          )}
          {!askOnly && STEP_MODES.includes(m.mode) && (
            <button type="button" onClick={m.check} disabled={!!m.busy} className={small}>{tm.check}</button>
          )}
        </div>
      )}
      {errorText && <p className="mt-1 text-[11.5px] text-red-400">{errorText}</p>}
    </div>
  );
}

function MinimizeButton({ m }: { m: Mentor }) {
  const { t } = useI18n();
  return (
    <button onClick={() => m.setMinimized(true)} title={t.mentor.minimize} aria-label={t.mentor.minimize}
      className="-mt-0.5 shrink-0 px-1 text-base leading-none text-zinc-500 hover:text-zinc-200">–</button>
  );
}

// The solution in plain words: the idea, the plan, a walk-through of the example, the cost and the traps
function BreakdownCard({ b, m, primary, onPrimary }: { b: Breakdown; m: Mentor; primary: string; onPrimary: () => void }) {
  const { t } = useI18n();
  const tm = t.mentor;
  const head = "mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300/90";
  return (
    <Card tone="rose">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 font-medium text-zinc-100">✦ {tm.breakdownTitle}</p>
        <MinimizeButton m={m} />
        <button onClick={() => m.setBreakdownOpen(false)} className="text-zinc-500 hover:text-zinc-200" aria-label={tm.close}>×</button>
      </div>
      <div className="mt-1.5 space-y-2">
        <section>
          <p className={head}>{tm.breakdownIdea}</p>
          <p className="text-zinc-100">{b.idea}</p>
        </section>
        <section>
          <p className={head}>{tm.breakdownPlan}</p>
          <ol className="list-decimal space-y-0.5 pl-5 text-zinc-200 marker:text-rose-400">
            {b.steps.map((st, i) => <li key={i}><Rich text={st} /></li>)}
          </ol>
        </section>
        {b.example && (
          <section>
            <p className={head}>{tm.breakdownExample}</p>
            <p className="text-zinc-300">{b.example}</p>
          </section>
        )}
        {b.complexity && (
          <section>
            <p className={head}>{tm.breakdownComplexity}</p>
            <p className="text-zinc-300">{b.complexity}</p>
          </section>
        )}
        {b.pitfalls.length > 0 && (
          <section>
            <p className={head}>{tm.breakdownPitfalls}</p>
            <ul className="list-disc space-y-0.5 pl-5 text-zinc-300 marker:text-amber-400">
              {b.pitfalls.map((x, i) => <li key={i}>{x}</li>)}
            </ul>
          </section>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <PhaseButton onClick={onPrimary}>{primary}</PhaseButton>
        <span className="text-[11.5px] text-zinc-500">{tm.breakdownNote}</span>
      </div>
      <CardActions m={m} askOnly />
    </Card>
  );
}

function AnnotationCard({ a, code, onAccept, onDismiss }: { a: Annotation; code: string; onAccept: () => void; onDismiss: () => void }) {
  const { t } = useI18n();
  const tm = t.mentor;
  const tone = a.severity === "error" ? "red" : a.severity === "warning" ? "amber" : "rose";
  const lines = code.split("\n");
  const before = a.fix ? lines.slice(a.fix.line - 1, a.fix.endLine).join("\n") : "";
  return (
    <Card tone={tone}>
      <div className="flex items-start gap-2">
        <span className={a.severity === "error" ? "text-red-400" : a.severity === "warning" ? "text-amber-300" : "text-rose-300"}>
          {a.severity === "error" ? "✕" : a.severity === "warning" ? "!" : "i"}
        </span>
        <p className="min-w-0 flex-1 text-zinc-200">{a.message}</p>
        {!a.fix && <button onClick={onDismiss} className="text-zinc-500 hover:text-zinc-200" aria-label={tm.reject}>×</button>}
      </div>
      {a.fix && (
        <div className="mt-1.5">
          <p className="mb-1 text-[11px] uppercase tracking-wide text-zinc-500">{tm.fix}</p>
          <pre className="overflow-x-auto rounded bg-zinc-950 px-2 py-1 font-mono text-[12px] leading-snug">
            {before.split("\n").map((l, i) => <span key={`b${i}`} className="block text-red-300/80">- {l}</span>)}
            {a.fix.code.split("\n").map((l, i) => <span key={`a${i}`} className="block text-emerald-300">+ {l}</span>)}
          </pre>
          <div className="mt-1.5 flex gap-2">
            <button onClick={onAccept} className="rounded bg-emerald-600/90 px-2.5 py-0.5 text-xs font-medium text-white hover:bg-emerald-500">✓ {tm.accept}</button>
            <button onClick={onDismiss} className="rounded border border-zinc-700 px-2.5 py-0.5 text-xs text-zinc-300 hover:text-zinc-100">{tm.reject}</button>
          </div>
        </div>
      )}
    </Card>
  );
}
