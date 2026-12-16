// Visual debugger: the step format recorded by supabase/functions/run-code/tracer.ts, and helpers
// to rebuild the objects at each step and decide what to draw.

export type Value = number | boolean | null | string | { r: number } | { s: string };
export type HeapObj =
  | { t: "list" | "tuple" | "deque" | "set"; c?: string; v: Value[]; n: number } // c: the type (Java, C++)
  | { t: "dict"; c?: string; v: [Value, Value][]; n: number }
  | { t: "node"; v: Value; next: Value }
  | { t: "tree"; v: Value; l: Value; r: Value }
  | { t: "obj"; c: string; v: [string, Value][] }
  | { t: "other"; c: string; s: string };
export type Frame = { fn: string; id: number; ln: number; l: [string, Value][] };
export type Step = {
  ln: number; ev: "call" | "line" | "return" | "exception"; f: Frame[]; o: number;
  rv?: Value; ex?: string; hid?: number; h?: Record<string, HeapObj>;
};
export type Trace = {
  mode: "trace"; input: string; status: string; truncated: boolean; steps: Step[];
  output: string; stdout: string; stderr: string | null;
};
export type Heap = Map<number, HeapObj>;

export const isRef = (v: Value): v is { r: number } => typeof v === "object" && v !== null && "r" in v;

/** The full heap at every step (each step only carries the objects that changed). */
export function buildHeaps(steps: Step[]): Heap[] {
  const out: Heap[] = [];
  let cur: Heap = new Map();
  for (const s of steps) {
    if (s.h) {
      cur = new Map(cur);
      for (const [k, v] of Object.entries(s.h)) cur.set(Number(k), v);
    }
    out.push(cur);
  }
  return out;
}

/** Object ids directly referenced by an object. */
export function children(o: HeapObj | undefined): number[] {
  if (!o) return [];
  const ids: number[] = [];
  const add = (v: Value) => { if (isRef(v)) ids.push(v.r); };
  switch (o.t) {
    case "list": case "tuple": case "deque": case "set": o.v.forEach(add); break;
    case "dict": o.v.forEach(([k, v]) => { add(k); add(v); }); break;
    case "node": add(o.v); add(o.next); break;
    case "tree": add(o.v); add(o.l); add(o.r); break;
    case "obj": o.v.forEach(([, v]) => add(v)); break;
  }
  return ids;
}

export function reachable(heap: Heap, root: number): Set<number> {
  const seen = new Set<number>();
  const stack = [root];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !heap.has(id)) continue;
    seen.add(id);
    stack.push(...children(heap.get(id)));
  }
  return seen;
}

/**
 * Which objects to draw as separate pictures: every object a variable points to, minus those
 * already drawn inside another one (a subtree, the rest of a linked list, a list inside a list).
 */
export function roots(heap: Heap, frames: Frame[], extra: Value[] = []): number[] {
  const cands: number[] = [];
  for (const f of frames) for (const [, v] of f.l) if (isRef(v) && !cands.includes(v.r)) cands.push(v.r);
  for (const v of extra) if (isRef(v) && !cands.includes(v.r)) cands.push(v.r);
  const reach = new Map(cands.map((c) => [c, reachable(heap, c)]));
  // Drop c when another candidate contains it; when two contain each other (a cycle), keep the first.
  const inside = (c: number, o: number) =>
    reach.get(o)!.has(c) && (!reach.get(c)!.has(o) || cands.indexOf(o) < cands.indexOf(c));
  return cands.filter((c) => !cands.some((o) => o !== c && inside(c, o)));
}

/** Variable names pointing at each object in a frame. */
export function labels(frame: Frame | undefined): Map<number, string[]> {
  const m = new Map<number, string[]>();
  for (const [name, v] of frame?.l ?? []) if (isRef(v)) m.set(v.r, [...(m.get(v.r) ?? []), name]);
  return m;
}

// Integer variables that look like positions in an array get drawn as pointers under it.
const INDEX_NAME = /^(i|j|k|l|r|p|q|lo|hi|low|high|mid|left|right|start|end|begin|slow|fast|idx|index|ptr|pos|cur|curr|read|write|w|top|bottom|row|col|p1|p2|i1|i2|a|b|x|y|first|last|head|tail|anchor)$|(_?idx|_?index|_?ptr|_?pos|Idx|Index|Ptr|Pos)$/;
export function pointers(frame: Frame | undefined, length: number): { name: string; at: number }[] {
  const out: { name: string; at: number }[] = [];
  for (const [name, v] of frame?.l ?? []) {
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= length && INDEX_NAME.test(name)) out.push({ name, at: v });
  }
  return out;
}
/** Row/column pairs for a grid: (r, c), (i, j), (row, col), (x, y). */
export function cellPointers(frame: Frame | undefined, rows: number, cols: number): { name: string; r: number; c: number }[] {
  const vars = new Map((frame?.l ?? []).filter(([, v]) => typeof v === "number").map(([k, v]) => [k, v as number]));
  const out: { name: string; r: number; c: number }[] = [];
  for (const [a, b] of [["r", "c"], ["i", "j"], ["row", "col"], ["x", "y"], ["nr", "nc"]]) {
    const r = vars.get(a), c = vars.get(b);
    if (r !== undefined && c !== undefined && r >= 0 && r < rows && c >= 0 && c < cols) out.push({ name: `${a},${b}`, r, c });
  }
  return out;
}

// Values are written the way the traced language prints them. Only one visualizer is open at a time.
let lang = "python";
let js = false;
export const setVizLanguage = (language: string) => { lang = language; js = language === "javascript"; };
export const isJsViz = () => js;
/** How the traced language writes "no value": None, null or nullptr. */
export const nullWord = () => (lang === "python" ? "None" : lang === "cpp" ? "nullptr" : "null");

/** Short text for a value, e.g. [2, 7, 11], {2: 0}, ListNode(1) (JS: null, true, "a", Map(1) {2 => 0}). */
export function preview(v: Value, heap: Heap, depth = 0): string {
  const py = lang === "python";
  if (v === null) return nullWord();
  if (typeof v === "boolean") return py ? (v ? "True" : "False") : String(v);
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return py ? JSON.stringify(v).replace(/^"|"$/g, "'") : JSON.stringify(v);
  if ("s" in v) return v.s;
  const o = heap.get(v.r);
  if (!o) return "…";
  if (depth > 1) return o.t === "node" ? "ListNode" : o.t === "tree" ? "TreeNode" : o.t === "obj" ? o.c : "…";
  const items = (xs: Value[], n: number) => xs.slice(0, 8).map((x) => preview(x, heap, depth + 1)).join(", ") + (n > 8 ? ", …" : "");
  switch (o.t) {
    case "list": return `[${items(o.v, o.n)}]`;
    case "tuple": return `(${items(o.v, o.n)})`;
    case "deque": return py ? `deque([${items(o.v, o.n)}])` : `[${items(o.v, o.n)}]`;
    case "set": return js ? `Set(${o.n}) {${items(o.v, o.n)}}` : o.n ? `{${items(o.v, o.n)}}` : "set()";
    case "dict":
      if (o.c === "Map") return `Map(${o.n}) {${o.v.slice(0, 6).map(([k, x]) => `${preview(k, heap, depth + 1)} => ${preview(x, heap, depth + 1)}`).join(", ")}${o.n > 6 ? ", …" : ""}}`;
      if (o.c === "Object") return `{${o.v.slice(0, 6).map(([k, x]) => `${typeof k === "string" && /^[A-Za-z_$][\w$]*$/.test(k) ? k : preview(k, heap, depth + 1)}: ${preview(x, heap, depth + 1)}`).join(", ")}${o.n > 6 ? ", …" : ""}}`;
      return `{${o.v.slice(0, 6).map(([k, x]) => `${preview(k, heap, depth + 1)}: ${preview(x, heap, depth + 1)}`).join(", ")}${o.n > 6 ? ", …" : ""}}`;
    case "node": return `ListNode(${preview(o.v, heap, depth + 1)})`;
    case "tree": return `TreeNode(${preview(o.v, heap, depth + 1)})`;
    case "obj": return o.c;
    case "other": return o.s;
  }
}

export const same = (a: Value | undefined, b: Value | undefined) => JSON.stringify(a) === JSON.stringify(b);
