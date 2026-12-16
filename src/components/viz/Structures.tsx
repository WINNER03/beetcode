"use client";

// Pictures of the objects in one visual-debugger step. Variables from the current frame are
// "hot" labels (rose); those from outer frames (the recursion path) are dimmer.
import { cellPointers, isJsViz, isRef, nullWord, pointers, preview, same, type Frame, type Heap, type HeapObj, type Value } from "@/lib/viz";

export type Ctx = {
  heap: Heap;
  prev: Heap | undefined;
  frame: Frame | undefined; // the current (innermost) frame
  hot: Map<number, string[]>; // object id -> names in the current frame
  cold: Map<number, string[]>; // object id -> names in outer frames
};

const CELL = 44; // px, array cell width
const GAP = 4;

// bare: short strings without quotes (grid cells like "1" / "0")
function Scalar({ v, heap, bare = false }: { v: Value; heap: Heap; bare?: boolean }) {
  const text = bare && typeof v === "string" && v.length <= 3 ? v : preview(v, heap);
  const cls = typeof v === "string" ? "text-emerald-300" : typeof v === "number" ? "text-sky-300" : isRef(v) ? "text-rose-300" : "text-zinc-300";
  return <span className={`font-mono ${cls}`}>{text}</span>;
}

function Names({ id, ctx }: { id: number; ctx: Ctx }) {
  const hot = ctx.hot.get(id) ?? [];
  const cold = (ctx.cold.get(id) ?? []).filter((n) => !hot.includes(n));
  if (!hot.length && !cold.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {hot.map((n) => <span key={"h" + n} className="rounded bg-rose-600 px-1.5 py-px font-mono text-[11px] font-semibold text-white">{n}</span>)}
      {cold.map((n) => <span key={"c" + n} className="rounded border border-zinc-600 px-1.5 py-px font-mono text-[11px] text-zinc-400">{n}</span>)}
    </span>
  );
}

const changedAt = (prev: HeapObj | undefined, i: number, v: Value) =>
  !!prev && "v" in prev && Array.isArray(prev.v) && (prev.t === "list" || prev.t === "tuple" || prev.t === "deque") && (i >= prev.v.length || !same(prev.v[i] as Value, v));

// ------------------------------------------------------------------ array
function ArrayView({ id, o, ctx }: { id: number; o: Extract<HeapObj, { v: Value[] }>; ctx: Ctx }) {
  const prev = ctx.prev?.get(id);
  const ptrs = pointers(ctx.frame, o.n);
  const stacks = new Map<number, number>();
  const placed = ptrs.map((p) => { const k = stacks.get(p.at) ?? 0; stacks.set(p.at, k + 1); return { ...p, row: k }; });
  const rows = Math.max(0, ...placed.map((p) => p.row + 1));
  const width = Math.max(o.v.length, ...ptrs.map((p) => p.at + 1)) * (CELL + GAP);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative" style={{ width }}>
        <div className="flex" style={{ gap: GAP }}>
          {o.v.map((v, i) => (
            <div key={i} className="flex flex-col items-center">
              <div
                key={changedAt(prev, i, v) ? `c${i}-${JSON.stringify(v)}` : `s${i}`}
                className={`flex h-11 items-center justify-center overflow-hidden rounded-md border text-sm ${changedAt(prev, i, v) ? "beet-viz-flash border-rose-500" : "border-zinc-700 bg-zinc-900"} ${ptrs.some((p) => p.at === i) ? "ring-2 ring-rose-500/60" : ""}`}
                style={{ width: CELL }}
                title={preview(v, ctx.heap)}
              >
                <span className="truncate px-1"><Scalar v={v} heap={ctx.heap} /></span>
              </div>
              <span className="mt-0.5 font-mono text-[10px] text-zinc-500">{i}</span>
            </div>
          ))}
          {o.n > o.v.length && <span className="self-center px-2 text-xs text-zinc-500">+{o.n - o.v.length}</span>}
        </div>
        {rows > 0 && (
          <div className="relative" style={{ height: rows * 22 + 4 }}>
            {placed.map((p) => (
              <span
                key={p.name}
                className="absolute flex -translate-x-1/2 flex-col items-center transition-[left] duration-300 ease-out"
                style={{ left: p.at * (CELL + GAP) + CELL / 2, top: p.row * 22 }}
              >
                {p.row === 0 && <span className="h-0 w-0 border-x-4 border-b-[6px] border-x-transparent border-b-rose-500" />}
                <span className="rounded bg-rose-600 px-1.5 font-mono text-[11px] font-semibold leading-4 text-white">{p.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ grid (list of lists)
function GridView({ o, ctx }: { o: Extract<HeapObj, { v: Value[] }>; ctx: Ctx }) {
  const rows = o.v.map((r) => (isRef(r) ? ctx.heap.get(r.r) : undefined)) as (Extract<HeapObj, { v: Value[] }> | undefined)[];
  const cols = Math.max(0, ...rows.map((r) => r?.v.length ?? 0));
  const hits = cellPointers(ctx.frame, rows.length, cols);
  return (
    <div className="overflow-x-auto">
      <table className="border-separate" style={{ borderSpacing: 3 }}>
        <thead>
          <tr><th />{Array.from({ length: cols }, (_, c) => <th key={c} className="font-mono text-[10px] font-normal text-zinc-500">{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, r) => {
            const prevRow = isRef(o.v[r]) ? ctx.prev?.get((o.v[r] as { r: number }).r) : undefined;
            return (
              <tr key={r}>
                <td className="pr-1 text-right font-mono text-[10px] text-zinc-500">{r}</td>
                {Array.from({ length: cols }, (_, c) => {
                  const v = row?.v[c];
                  const hit = hits.find((h) => h.r === r && h.c === c);
                  const changed = v !== undefined && changedAt(prevRow, c, v);
                  return (
                    <td key={c} title={hit?.name}
                      className={`h-8 min-w-8 rounded border px-1 text-center text-xs ${hit ? "border-rose-500 bg-rose-500/25" : changed ? "beet-viz-flash border-rose-500" : "border-zinc-700 bg-zinc-900"}`}>
                      {v !== undefined && <Scalar v={v} heap={ctx.heap} bare />}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ dict / set
function DictView({ id, o, ctx }: { id: number; o: Extract<HeapObj, { t: "dict" }>; ctx: Ctx }) {
  const prev = ctx.prev?.get(id);
  const before = new Map(prev?.t === "dict" ? prev.v.map(([k, v]) => [JSON.stringify(k), JSON.stringify(v)]) : []);
  if (!o.n) return <p className="font-mono text-sm text-zinc-500">{"{ }"}</p>;
  return (
    <table className="text-sm">
      <tbody>
        {o.v.map(([k, v]) => {
          const changed = !!prev && before.get(JSON.stringify(k)) !== JSON.stringify(v);
          return (
            <tr key={JSON.stringify(k) + (changed ? JSON.stringify(v) : "")} className={changed ? "beet-viz-flash" : ""}>
              <td className="border border-zinc-700 bg-zinc-900 px-2.5 py-1"><Scalar v={k} heap={ctx.heap} /></td>
              <td className="px-1.5 text-zinc-500">→</td>
              <td className="border border-zinc-700 px-2.5 py-1"><Scalar v={v} heap={ctx.heap} /></td>
            </tr>
          );
        })}
        {o.n > o.v.length && <tr><td colSpan={3} className="pt-1 text-xs text-zinc-500">+{o.n - o.v.length}</td></tr>}
      </tbody>
    </table>
  );
}

function SetView({ id, o, ctx }: { id: number; o: Extract<HeapObj, { v: Value[] }>; ctx: Ctx }) {
  const prev = ctx.prev?.get(id);
  const had = new Set(prev && "v" in prev && Array.isArray(prev.v) ? (prev.v as Value[]).map((x) => JSON.stringify(x)) : []);
  if (!o.n) return <p className="font-mono text-sm text-zinc-500">set()</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {o.v.map((v) => (
        <span key={JSON.stringify(v)} className={`rounded-full border px-2.5 py-0.5 text-sm ${prev && !had.has(JSON.stringify(v)) ? "beet-viz-flash border-rose-500" : "border-zinc-700 bg-zinc-900"}`}>
          <Scalar v={v} heap={ctx.heap} />
        </span>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ linked list
function ChainView({ id, ctx }: { id: number; ctx: Ctx }) {
  const nodes: number[] = [];
  let cur: Value = { r: id };
  let loop: number | null = null;
  while (isRef(cur)) {
    if (nodes.includes(cur.r)) { loop = nodes.indexOf(cur.r); break; }
    const o = ctx.heap.get(cur.r);
    if (!o || o.t !== "node" || nodes.length > 60) break;
    nodes.push(cur.r);
    cur = o.next;
  }
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex w-max items-end gap-1">
        {nodes.map((n) => {
          const o = ctx.heap.get(n) as Extract<HeapObj, { t: "node" }>;
          const hot = ctx.hot.has(n);
          return (
            <div key={n} className="flex items-end gap-1">
              <div className="flex flex-col items-center gap-1">
                <div className="min-h-5"><Names id={n} ctx={ctx} /></div>
                <div className={`flex h-11 min-w-11 items-center justify-center rounded-lg border-2 px-2 text-sm transition-colors ${hot ? "border-rose-500 bg-rose-500/15" : "border-zinc-600 bg-zinc-900"}`}>
                  <Scalar v={o.v} heap={ctx.heap} />
                </div>
              </div>
              <span className="mb-3 text-zinc-500">→</span>
            </div>
          );
        })}
        <span className="mb-3 font-mono text-xs text-zinc-500">{loop !== null ? `↺ #${loop}` : nullWord()}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ binary tree
function TreeView({ id, ctx }: { id: number; ctx: Ctx }) {
  type P = { id: number; x: number; y: number; parent: number | null };
  const placed: P[] = [];
  const seen = new Set<number>();
  let slot = 0;
  const walk = (v: Value, depth: number, parent: number | null) => {
    if (!isRef(v) || seen.has(v.r) || placed.length > 120) return;
    const o = ctx.heap.get(v.r);
    if (!o || o.t !== "tree") return;
    seen.add(v.r);
    walk(o.l, depth + 1, v.r);
    placed.push({ id: v.r, x: slot++, y: depth, parent });
    walk(o.r, depth + 1, v.r);
  };
  walk({ r: id }, 0, null);
  const W = 46, H = 62, R = 17;
  const pos = new Map(placed.map((p) => [p.id, p]));
  const width = Math.max(1, slot) * W, height = (Math.max(0, ...placed.map((p) => p.y)) + 1) * H;
  const cx = (p: P) => p.x * W + W / 2, cy = (p: P) => p.y * H + 26;
  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative" style={{ width, height }}>
        <svg width={width} height={height} className="absolute inset-0" aria-hidden="true">
          {placed.filter((p) => p.parent !== null).map((p) => {
            const q = pos.get(p.parent!)!;
            return <line key={p.id} x1={cx(q)} y1={cy(q)} x2={cx(p)} y2={cy(p)} className="stroke-zinc-600" strokeWidth={2} />;
          })}
        </svg>
        {placed.map((p) => {
          const o = ctx.heap.get(p.id) as Extract<HeapObj, { t: "tree" }>;
          const hot = ctx.hot.has(p.id), cold = ctx.cold.has(p.id);
          return (
            <div key={p.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: cx(p), top: cy(p) }}>
              <div
                className={`flex items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors duration-200 ${hot ? "border-rose-400 bg-rose-600 text-white" : cold ? "border-rose-500/60 bg-rose-500/10" : "border-zinc-600 bg-zinc-900"}`}
                style={{ width: R * 2, height: R * 2 }}
              >
                <Scalar v={o.v} heap={ctx.heap} />
              </div>
              {(hot || cold) && <div className="absolute top-full mt-0.5 whitespace-nowrap"><Names id={p.id} ctx={ctx} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ any object
export function StructureView({ id, ctx, depth = 0 }: { id: number; ctx: Ctx; depth?: number }) {
  const o = ctx.heap.get(id);
  if (!o) return <span className="text-zinc-500">…</span>;
  switch (o.t) {
    case "list": case "tuple": case "deque": {
      const isGrid = o.v.length > 0 && o.v.length <= 30 && o.v.every((r) => {
        const x = isRef(r) ? ctx.heap.get(r.r) : undefined;
        return x && (x.t === "list" || x.t === "tuple") && x.v.every((c) => !isRef(c as Value));
      });
      return isGrid ? <GridView o={o} ctx={ctx} /> : <ArrayView id={id} o={o} ctx={ctx} />;
    }
    case "set": return <SetView id={id} o={o} ctx={ctx} />;
    case "dict": return <DictView id={id} o={o} ctx={ctx} />;
    case "node": return <ChainView id={id} ctx={ctx} />;
    case "tree": return <TreeView id={id} ctx={ctx} />;
    case "other": return <span className="font-mono text-sm text-zinc-300">{o.s}</span>;
    case "obj":
      return (
        <div className="space-y-2">
          {o.v.length === 0 && <p className="text-sm text-zinc-500">{o.c}()</p>}
          {o.v.map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-start gap-2 text-sm">
              <span className="pt-0.5 font-mono text-zinc-400">.{k}</span>
              {isRef(v) && depth < 2
                ? <div className="min-w-0 flex-1"><StructureView id={v.r} ctx={ctx} depth={depth + 1} /></div>
                : <Scalar v={v} heap={ctx.heap} />}
            </div>
          ))}
        </div>
      );
  }
}

export function kindLabel(o: HeapObj | undefined): string {
  if (!o) return "";
  switch (o.t) {
    // Java and C++ name the exact type: vector, int[], ArrayList, HashSet, queue…
    case "list": return `${o.c ?? (isJsViz() ? "array" : "list")} · ${o.n}`;
    case "tuple": return `${o.c ?? "tuple"} · ${o.n}`;
    case "deque": return `${o.c ?? "deque"} · ${o.n}`;
    case "set": return `${o.c ?? (isJsViz() ? "Set" : "set")} · ${o.n}`;
    case "dict": return `${o.c === "Object" ? "object" : o.c ?? "dict"} · ${o.n}`;
    case "node": return "linked list";
    case "tree": return "binary tree";
    case "obj": return o.c;
    case "other": return o.c;
  }
}

export { Names, Scalar };
