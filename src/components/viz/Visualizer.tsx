"use client";

// Visual debugger: plays back a recorded run of the user's code (Python, JavaScript, Java or C++), one step at a time.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { buildHeaps, labels, preview, roots, same, setVizLanguage, type Trace, type Value } from "@/lib/viz";
import { kindLabel, Names, Scalar, StructureView, type Ctx } from "./Structures";

type Props = {
  code: string;
  language: string;
  caseCount: number;
  initialCase: number;
  load: (caseIndex: number) => Promise<Trace | { error: string }>;
  onClose: () => void;
};

const SPEEDS = [0.5, 1, 2, 4];

export default function Visualizer({ code, language, caseCount, initialCase, load, onClose }: Props) {
  const { t } = useI18n();
  const z = t.viz;
  const [caseIdx, setCaseIdx] = useState(initialCase);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const codeRef = useRef<HTMLDivElement>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const supported = ["python", "javascript", "java", "cpp"].includes(language);
  setVizLanguage(language); // previews print values the way this language does

  // ------------------------------------------------------------ load a case
  const run = useCallback(async (c: number) => {
    setCaseIdx(c); setLoading(true); setError(null); setTrace(null); setI(0); setPlaying(false);
    const r = await loadRef.current(c);
    setLoading(false);
    if ("error" in r) setError(r.error);
    else setTrace(r);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (supported) run(initialCase); }, []);

  const steps = useMemo(() => trace?.steps ?? [], [trace]);
  const heaps = useMemo(() => buildHeaps(steps), [steps]);
  const n = steps.length;
  const last = Math.max(0, n - 1);

  // ------------------------------------------------------------ playback + keys
  useEffect(() => {
    if (!playing) return;
    if (i >= last) { setPlaying(false); return; }
    const id = setTimeout(() => setI((x) => Math.min(last, x + 1)), 700 / speed);
    return () => clearTimeout(id);
  }, [playing, i, last, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") { e.preventDefault(); setPlaying(false); setI((x) => Math.min(last, x + 1)); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); setPlaying(false); setI((x) => Math.max(0, x - 1)); }
      else if (e.key === "Home") { e.preventDefault(); setI(0); }
      else if (e.key === "End") { e.preventDefault(); setI(last); }
      else if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, onClose]);

  // keep the current line in view
  const step = steps[i];
  useEffect(() => {
    codeRef.current?.querySelector("[data-current]")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step?.ln]);

  // ------------------------------------------------------------ what to draw
  const heap = useMemo(() => heaps[i] ?? new Map(), [heaps, i]);
  const prevHeap = i > 0 ? heaps[i - 1] : undefined;
  const frames = useMemo(() => step?.f ?? [], [step]);
  const current = frames[frames.length - 1];
  const prevFrame = i > 0 ? steps[i - 1].f.find((f) => f.id === current?.id) : undefined;
  const ctx: Ctx = useMemo(() => {
    const cold = new Map<number, string[]>();
    for (const f of frames.slice(0, -1)) for (const [id, names] of labels(f)) cold.set(id, [...(cold.get(id) ?? []), ...names]);
    return { heap, prev: prevHeap, frame: current, hot: labels(current), cold };
  }, [heap, prevHeap, current, frames]);
  const drawn = useMemo(() => roots(heap, frames, step?.rv !== undefined ? [step.rv] : []), [heap, frames, step]);
  const lines = code.split("\n");
  const prevLine = i > 0 ? steps[i - 1].ln : null;
  const stdout = trace ? trace.stdout.slice(0, step?.o ?? trace.stdout.length) : "";
  const atEnd = n > 0 && i === last;

  const event = !step ? null
    : step.ev === "call" ? { tone: "sky", text: z.event.call(step.f[step.f.length - 1]?.fn ?? "") }
    : step.ev === "return" ? { tone: "emerald", text: z.event.return(preview(step.rv ?? null, heap)) }
    : step.ev === "exception" ? { tone: "red", text: z.event.exception(step.ex ?? "") }
    : null;

  const btn = "flex h-8 w-8 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800 disabled:opacity-30";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950/97 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={z.title}>
      {/* header */}
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-800 px-4">
        <span className="flex items-center gap-2 font-semibold">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 text-rose-500" aria-hidden="true"><path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" /><circle cx="12" cy="12" r="3" /></svg>
          {z.title}
          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-300">{z.beta}</span>
        </span>
        {supported && caseCount > 1 && (
          <div className="ml-4 flex gap-1">
            {Array.from({ length: caseCount }, (_, c) => (
              <button key={c} onClick={() => run(c)} disabled={loading}
                className={`rounded-md px-2.5 py-1 text-xs ${c === caseIdx ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"}`}>
                {z.case(c + 1)}
              </button>
            ))}
          </div>
        )}
        <span className="ml-auto hidden text-xs text-zinc-500 md:inline">{z.keys}</span>
        <button onClick={onClose} aria-label={z.close} className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      {!supported ? (
        <div className="m-auto max-w-md p-6 text-center text-zinc-300">{z.pythonOnly}</div>
      ) : loading ? (
        <div className="m-auto flex items-center gap-3 text-zinc-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-rose-500" /> {z.loading}
        </div>
      ) : error ? (
        <div className="m-auto max-w-lg rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>
      ) : trace && (
        <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] lg:grid-cols-[minmax(340px,38%)_1fr] lg:grid-rows-1">
          {/* ------------------------------------------------ code + controls + output */}
          <div className="flex min-h-0 flex-col border-b border-zinc-800 lg:border-b-0 lg:border-r">
            <div ref={codeRef} className="max-h-[38vh] min-h-0 flex-1 overflow-auto py-2 font-mono text-[13px] leading-6 lg:max-h-none">
              {lines.map((line, k) => {
                const no = k + 1;
                const isCur = step?.ln === no;
                const wasPrev = !isCur && prevLine === no;
                return (
                  <div key={k} data-current={isCur ? "" : undefined}
                    className={`flex pr-3 ${isCur ? (step?.ev === "exception" ? "bg-red-500/20" : "bg-rose-500/20") : wasPrev ? "bg-zinc-800/50" : ""}`}>
                    <span className={`w-6 shrink-0 text-center ${isCur ? "text-rose-400" : "text-transparent"}`}>{isCur ? "➜" : wasPrev ? "·" : ""}</span>
                    <span className="w-8 shrink-0 select-none pr-3 text-right text-zinc-600">{no}</span>
                    <span className="whitespace-pre text-zinc-200">{line || " "}</span>
                  </div>
                );
              })}
            </div>

            {/* controls */}
            <div className="shrink-0 border-t border-zinc-800 px-4 py-3">
              <input type="range" min={0} max={last} value={i} onChange={(e) => { setPlaying(false); setI(Number(e.target.value)); }}
                className="w-full accent-rose-500" aria-label={z.step(i + 1, n)} disabled={!n} />
              <div className="mt-2 flex items-center gap-1">
                <button className={btn} onClick={() => setI(0)} disabled={i === 0} aria-label={z.first}>⏮</button>
                <button className={btn} onClick={() => { setPlaying(false); setI((x) => Math.max(0, x - 1)); }} disabled={i === 0} aria-label={z.prev}>◀</button>
                <button onClick={() => { if (atEnd) setI(0); setPlaying((p) => !p); }} disabled={!n}
                  className="mx-1 flex h-9 items-center gap-1.5 rounded-md bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-40">
                  {playing ? `❚❚ ${z.pause}` : `▶ ${z.play}`}
                </button>
                <button className={btn} onClick={() => { setPlaying(false); setI((x) => Math.min(last, x + 1)); }} disabled={i >= last} aria-label={z.next}>▶</button>
                <button className={btn} onClick={() => setI(last)} disabled={i >= last} aria-label={z.last}>⏭</button>
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label={z.speed}
                  className="ml-2 rounded-md border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-xs text-zinc-300">
                  {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
                </select>
                <span className="ml-auto font-mono text-xs text-zinc-400">{n ? z.step(i + 1, n) : "–"}</span>
              </div>
            </div>

            {/* output */}
            <div className="max-h-48 shrink-0 space-y-2 overflow-auto border-t border-zinc-800 px-4 py-3 text-sm">
              {trace.truncated && <p className="text-amber-300">{z.truncated(n)}</p>}
              {!n && <p className="text-zinc-400">{z.noSteps}</p>}
              <div>
                <p className="text-xs text-zinc-500">{z.stdout}</p>
                <pre className="mt-1 min-h-6 whitespace-pre-wrap rounded bg-zinc-900 px-2 py-1 font-mono text-xs text-zinc-300">{stdout}</pre>
              </div>
              {atEnd && trace.output && (
                <p><span className="text-xs text-zinc-500">{z.result} </span><span className="font-mono text-emerald-300">{trace.output}</span></p>
              )}
              {(atEnd || !n) && trace.stderr && <pre className="whitespace-pre-wrap font-mono text-xs text-red-300">{trace.stderr}</pre>}
            </div>
          </div>

          {/* ------------------------------------------------ structures + call stack */}
          <div className="min-h-0 overflow-auto p-4 lg:p-6">
            {event && (
              <p className={`mb-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${
                event.tone === "sky" ? "bg-sky-500/15 text-sky-300" : event.tone === "emerald" ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
                {event.text}
              </p>
            )}

            <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{z.structures}</h3>
            {drawn.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">{z.noStructures}</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-4">
                {drawn.map((id) => (
                  <section key={id} className="min-w-0 max-w-full rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <Names id={id} ctx={ctx} />
                      {step?.rv !== undefined && same(step.rv, { r: id }) && <span className="rounded bg-emerald-600 px-1.5 py-px text-[11px] font-semibold text-white">{z.returned}</span>}
                      <span className="text-xs text-zinc-500">{kindLabel(heap.get(id))}</span>
                    </div>
                    <StructureView id={id} ctx={ctx} />
                  </section>
                ))}
              </div>
            )}

            <h3 className="mt-8 text-xs font-semibold uppercase tracking-wide text-zinc-500">{z.callStack}</h3>
            <div className="mt-3 space-y-2">
              {step?.hid ? <p className="text-xs text-zinc-500">{z.moreFrames(step.hid)}</p> : null}
              {[...frames].reverse().map((f, k) => {
                const isCur = k === 0;
                return (
                  <div key={`${f.id}-${k}`} className={`rounded-lg border p-3 ${isCur ? "border-rose-500/50 bg-rose-500/5" : "border-zinc-800 opacity-70"}`}>
                    <p className="mb-2 font-mono text-sm">
                      <span className={isCur ? "text-rose-300" : "text-zinc-400"}>{f.fn}</span>
                      <span className="text-zinc-600"> · {z.line(f.ln)}</span>
                    </p>
                    {f.l.length === 0 ? <p className="text-xs text-zinc-500">{z.noVars}</p> : (
                      <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        {f.l.map(([name, v]) => {
                          const before = isCur ? prevFrame?.l.find(([k2]) => k2 === name)?.[1] : undefined;
                          const changed = isCur && i > 0 && step?.ev === "line" && (before === undefined || !same(before as Value, v));
                          return (
                            <div key={name} className="contents">
                              <span className="font-mono text-zinc-400">{name}</span>
                              <span key={changed ? JSON.stringify(v) : name} className={`truncate rounded px-1 ${changed ? "beet-viz-flash" : ""}`}><Scalar v={v} heap={heap} /></span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
