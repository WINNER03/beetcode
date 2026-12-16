// "How a coding interview goes": the five steps as a vertical flowchart, with the two decision points
// (agreeing on an approach, finding a bug in the dry run) and the loops back they can cause.
// No hooks, so it renders in server pages (Roadmap) and client components (Interviewer tab) alike.
import type { Dict } from "@/lib/i18n/dictionaries";

type Text = Dict["interviewFlow"];

export default function InterviewFlowMap({ text, compact = false }: { text: Text; compact?: boolean }) {
  const [clarify, approaches, buyIn, code, dryRun] = text.steps;
  return (
    <div className={`mx-auto flex flex-col items-center ${compact ? "max-w-sm text-[13px]" : "max-w-xl text-sm"}`}>
      <Pill>{text.start}</Pill>
      <Line />
      <Step n={1} step={clarify} />
      <Line />
      <Step n={2} step={approaches} />
      <Line />
      <Decision question={text.agree} loop={text.agreeNo} branch={text.no} />
      <Line label={text.yes} />
      <Step n={3} step={buyIn} />
      <Line />
      <Step n={4} step={code} />
      <Line />
      <Step n={5} step={dryRun} />
      <Line />
      <Decision question={text.bug} loop={text.bugYes} branch={text.yes} />
      <Line label={text.no} />
      <Pill done>{text.done}</Pill>
    </div>
  );
}

function Pill({ children, done = false }: { children: React.ReactNode; done?: boolean }) {
  return (
    <span className={`rounded-full px-4 py-1.5 font-semibold ${done ? "bg-emerald-600 text-white" : "bg-zinc-800 text-zinc-200 ring-1 ring-zinc-700"}`}>
      {done ? "✓ " : ""}{children}
    </span>
  );
}

function Line({ label }: { label?: string }) {
  return (
    <div className="relative flex h-7 w-full justify-center" aria-hidden={!label}>
      <span className="h-full w-0.5 bg-gradient-to-b from-rose-500/70 to-rose-500/30" />
      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 text-[10px] leading-none text-rose-500/70">▼</span>
      {label && <span className="absolute left-1/2 top-1/2 ml-3 -translate-y-1/2 text-xs font-semibold text-emerald-400">{label}</span>}
    </div>
  );
}

function Step({ n, step }: { n: number; step: { title: string; points: string[] } }) {
  return (
    <div className="beet-lift w-full rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-500/10 to-fuchsia-500/5 p-3.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">{n}</span>
        <span className="font-semibold text-zinc-100">{step.title}</span>
      </div>
      <ul className="mt-2 space-y-1 pl-[2.375rem] text-zinc-400">
        {step.points.map((p) => <li key={p} className="list-disc marker:text-rose-500/60">{p}</li>)}
      </ul>
    </div>
  );
}

// A diamond-styled question with its "loop back" branch shown beside it
function Decision({ question, loop, branch }: { question: string; loop: string; branch: string }) {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="rounded-lg border-2 border-amber-400/60 bg-amber-400/10 px-4 py-2 text-center font-semibold text-amber-500 [clip-path:polygon(6%_0,94%_0,100%_50%,94%_100%,6%_100%,0_50%)]">
        ◆ {question}
      </div>
      <div className="flex items-center gap-2 rounded-md border border-dashed border-amber-400/40 px-3 py-1 text-xs text-zinc-300">
        <span className="font-semibold text-amber-500">{branch}</span>
        <span aria-hidden="true">↺</span>
        <span>{loop}</span>
      </div>
    </div>
  );
}
