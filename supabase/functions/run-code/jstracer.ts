// Visual debugger for JavaScript (Node 12 on Judge0).
//
// JavaScript has no sys.settrace, so the user's code is instrumented instead: it is parsed (acorn)
// and small calls are spliced in, on the same lines so line numbers do not move:
//   function bodies   { __vz.e(name, line, vars); try { ...body... } catch (e) { __vz.x(e); throw e; } finally { __vz.p(); } }
//   before statements __vz.s(line, vars);          (unbraced if/loop bodies get wrapped in { })
//   return values     return __vz.r(line, vars, value);
// `vars` is an arrow function listing the variables in scope at that point as [name, getter] pairs
// (parameters, earlier declarations, closure variables the function uses, and `this`), so the
// recorder can read their current values; getters for not-yet-initialised `let`s just fail quietly.
// Generators, async functions, expression-bodied arrows and .sort() comparators are not traced.
//
// The runtime (jsTracerRuntime) records steps in exactly the same format as the Python tracer
// (see tracer.ts), so the same player shows both.
import { TRACE_MARKER, MAX_STEPS } from "./tracer.ts";

// deno-lint-ignore no-explicit-any
type Node = any;
type Parse = (code: string, opts: Record<string, unknown>) => Node;
type Insertion = { at: number; text: string; close: boolean; seq: number };

const isFunction = (n: Node) =>
  n && (n.type === "FunctionDeclaration" || n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression");

function patternNames(p: Node, out: string[] = []): string[] {
  if (!p) return out;
  switch (p.type) {
    case "Identifier": out.push(p.name); break;
    case "AssignmentPattern": patternNames(p.left, out); break;
    case "RestElement": patternNames(p.argument, out); break;
    case "ArrayPattern": p.elements.forEach((e: Node) => patternNames(e, out)); break;
    case "ObjectPattern": p.properties.forEach((q: Node) => patternNames(q.type === "RestElement" ? q.argument : q.value, out)); break;
  }
  return out;
}
const declNames = (d: Node) => (d?.type === "VariableDeclaration" ? d.declarations.flatMap((x: Node) => patternNames(x.id)) : []);

function children(n: Node): Node[] {
  const out: Node[] = [];
  for (const k of Object.keys(n)) {
    if (k === "type" || k === "start" || k === "end" || k === "loc") continue;
    const v = n[k];
    if (Array.isArray(v)) v.forEach((x) => x && typeof x.type === "string" && out.push(x));
    else if (v && typeof v.type === "string") out.push(v);
  }
  return out;
}

function usedNames(n: Node, out = new Set<string>()): Set<string> {
  if (!n) return out;
  if (n.type === "Identifier") out.add(n.name);
  for (const [k, c] of Object.entries(n)) {
    if (k === "loc") continue;
    // obj.prop and { prop: x } keys are not variables
    if (k === "property" && n.type === "MemberExpression" && !n.computed) continue;
    if (k === "key" && (n.type === "Property" || n.type === "MethodDefinition" || n.type === "PropertyDefinition") && !n.computed) continue;
    if (Array.isArray(c)) c.forEach((x) => x && typeof x.type === "string" && usedNames(x, out));
    else if (c && typeof (c as Node).type === "string") usedNames(c, out);
  }
  return out;
}

const nameOf = (n: Node): string | null =>
  !n ? null : n.type === "Identifier" ? n.name : n.type === "MemberExpression" && !n.computed ? n.property.name
    : n.type === "Literal" ? String(n.value) : null;

export function instrumentJs(code: string, parse: Parse): { code: string } | { error: string } {
  let ast: Node;
  try {
    ast = parse(code, { ecmaVersion: 2022, sourceType: "script", locations: true });
  } catch (e) {
    return { error: (e as Error).message };
  }
  const ins: Insertion[] = [];
  let seq = 0;
  const open = (at: number, text: string) => ins.push({ at, text, close: false, seq: seq++ });
  const close = (at: number, text: string) => ins.push({ at, text, close: true, seq: seq++ });
  const ok = (name: string) => !name.startsWith("__vz") && name !== "arguments";

  // ---- one traced function
  function visitFunction(fn: Node, name: string, outer: string[]) {
    if (fn.async || fn.generator || fn.body.type !== "BlockStatement") {
      // not traced, but functions nested inside a block body still are
      if (fn.body.type === "BlockStatement") walkList(fn.body.body, [], null);
      return;
    }
    const params = fn.params.flatMap((p: Node) => patternNames(p)).filter(ok);
    const used = usedNames(fn.body);
    const closure = outer.filter((n) => used.has(n) && !params.includes(n));
    const self = fn.type !== "ArrowFunctionExpression";
    const ctx = { self, closure };
    const line = fn.loc.start.line;
    open(fn.body.start + 1, `__vz.e(${JSON.stringify(name)}, ${line}, ${getter(params, ctx)}); try {`);
    walkList(fn.body.body, params, ctx);
    close(fn.body.end - 1, "} catch (__vzE) { __vz.x(__vzE); throw __vzE; } finally { __vz.p(); }");
  }

  type Ctx = { self: boolean; closure: string[] } | null;
  function getter(visible: string[], ctx: Ctx) {
    const names = [...new Set([...visible, ...(ctx?.closure ?? [])])].filter(ok);
    const pairs = names.map((n) => `[${JSON.stringify(n)}, () => ${n}]`);
    if (ctx?.self) pairs.push(`["this", () => this]`);
    return `() => [${pairs.join(", ")}]`;
  }

  function visitClass(c: Node, visible: string[]) {
    if (c.superClass) visitNode(c.superClass, visible, null);
    for (const m of c.body.body) {
      const key = nameOf(m.key) ?? "(method)";
      if (m.type === "MethodDefinition") visitFunction(m.value, key, visible);
      else if (m.value) visitNode(m.value, visible, key);
    }
  }

  // ---- expressions: only nested functions and classes matter
  function visitNode(n: Node, visible: string[], hint: string | null) {
    if (!n || typeof n.type !== "string") return;
    if (isFunction(n)) return visitFunction(n, hint ?? (n.id ? n.id.name : "(anonymous)"), visible);
    if (n.type === "ClassExpression" || n.type === "ClassDeclaration") return visitClass(n, visible);
    switch (n.type) {
      case "AssignmentExpression": visitNode(n.left, visible, null); visitNode(n.right, visible, nameOf(n.left)); return;
      case "VariableDeclarator": visitNode(n.init, visible, nameOf(n.id)); return;
      case "Property": if (n.computed) visitNode(n.key, visible, null); visitNode(n.value, visible, nameOf(n.key)); return;
      case "CallExpression":
        visitNode(n.callee, visible, null);
        // comparators run hundreds of times: not worth a step each
        if (n.callee.type === "MemberExpression" && nameOf(n.callee) === "sort") return;
        n.arguments.forEach((a: Node) => visitNode(a, visible, null));
        return;
    }
    for (const c of children(n)) visitNode(c, visible, null);
  }

  // ---- statements
  // One step per source line, like Python: a statement on the same line as the one hooked just
  // before it (`a(); b();`, `if (x) { y(); }`) gets no hook of its own. Loop bodies pass
  // sameLine 0 so every iteration still shows.
  function walkList(list: Node[], visible: string[], ctx: Ctx, sameLine = 0) {
    const local = [...visible];
    for (const s of list) if (s.type === "FunctionDeclaration" && s.id) local.push(s.id.name);
    let last = sameLine;
    for (const s of list) {
      walkStatement(s, local, ctx, false, s.loc.start.line === last);
      last = s.loc.start.line;
      local.push(...declNames(s));
      if (s.type === "ClassDeclaration" && s.id) local.push(s.id.name);
    }
  }
  function walkBody(s: Node, visible: string[], ctx: Ctx, sameLine = 0) {
    if (!s) return;
    if (s.type === "BlockStatement") walkList(s.body, visible, ctx, sameLine);
    else walkStatement(s, visible, ctx, true, s.loc.start.line === sameLine);
  }
  function walkStatement(s: Node, visible: string[], ctx: Ctx, wrap: boolean, noHook: boolean) {
    // top-level (untraced) code: globals are not shown as variables, like Python
    if (s.type === "FunctionDeclaration") return visitFunction(s, s.id.name, ctx ? [...visible, ...ctx.closure] : []);
    if (s.type === "EmptyStatement") return;
    if (s.type === "BlockStatement") return walkList(s.body, visible, ctx);
    const line = s.loc.start.line;
    const traced = ctx !== null;
    if (traced && wrap) open(s.start, "{");
    if (traced && !noHook && s.type !== "ClassDeclaration") open(s.start, `__vz.s(${line}, ${getter(visible, ctx)});`);
    const inner = (v: string[]) => (ctx ? [...v, ...ctx.closure] : []);
    switch (s.type) {
      case "IfStatement": visitNode(s.test, inner(visible), null); walkBody(s.consequent, visible, ctx, line); walkBody(s.alternate, visible, ctx, line); break;
      case "ForStatement": {
        const v2 = [...visible, ...declNames(s.init)];
        visitNode(s.init, inner(v2), null); visitNode(s.test, inner(v2), null); visitNode(s.update, inner(v2), null);
        walkBody(s.body, v2, ctx); break;
      }
      case "ForInStatement": case "ForOfStatement": {
        const v2 = [...visible, ...(s.left.type === "VariableDeclaration" ? declNames(s.left) : [])];
        visitNode(s.right, inner(visible), null); walkBody(s.body, v2, ctx); break;
      }
      case "WhileStatement": case "DoWhileStatement": visitNode(s.test, inner(visible), null); walkBody(s.body, visible, ctx); break;
      case "ReturnStatement":
        if (traced) {
          if (s.argument) { open(s.argument.start, `__vz.r(${line}, ${getter(visible, ctx)}, (`); close(s.argument.end, "))"); }
          else open(s.start + 6, ` __vz.r(${line}, ${getter(visible, ctx)}, undefined)`);
        }
        visitNode(s.argument, inner(visible), null); break;
      case "TryStatement":
        walkList(s.block.body, visible, ctx);
        if (s.handler) walkList(s.handler.body.body, [...visible, ...patternNames(s.handler.param)], ctx);
        if (s.finalizer) walkList(s.finalizer.body, visible, ctx);
        break;
      case "SwitchStatement": {
        visitNode(s.discriminant, inner(visible), null);
        const local = [...visible];
        for (const c of s.cases) { visitNode(c.test, inner(local), null); for (const x of c.consequent) { walkStatement(x, local, ctx, false, false); local.push(...declNames(x)); } }
        break;
      }
      // a hook between a label and its loop would break `continue label`
      case "LabeledStatement": walkStatement(s.body, visible, ctx, false, true); break;
      case "ClassDeclaration": visitClass(s, inner(visible)); break;
      default: for (const c of children(s)) visitNode(c, inner(visible), null);
    }
    if (traced && wrap) close(s.end, "}");
  }

  walkList(ast.body, [], null);

  // Apply from the end so earlier offsets stay valid. At one offset: closing text before opening
  // text; inner closes before outer ones, outer opens before inner ones.
  ins.sort((a, b) => a.at - b.at || (a.close === b.close ? (a.close ? b.seq - a.seq : a.seq - b.seq) : a.close ? -1 : 1));
  let out = "", pos = 0;
  for (const x of ins) { out += code.slice(pos, x.at) + x.text; pos = x.at; }
  return { code: out + code.slice(pos) };
}

// The recorder itself, placed after the user's code and before the harness. Node 12 syntax only.
export function jsTracerRuntime(): string {
  return `
// ---- Beetcode visual debugger ----
var __vz = (function () {
  var MAX = ${MAX_STEPS}, MAXB = 700000, ITEMS = 60, OBJS = 400;
  var parts = [], bytes = 0, trunc = false, done = false;
  var ids = new Map(), nid = 0, prev = new Map(), stack = [], nf = 0, out = 0;
  var realWrite = process.stdout.write;
  process.stdout.write = function (chunk) { out += String(chunk).length; return realWrite.apply(process.stdout, arguments); };
  function key(o) { var k = ids.get(o); if (k === undefined) { k = ++nid; ids.set(o, k); } return k; }
  function enc(v, heap, budget) {
    var t = typeof v;
    if (v === null) return null;
    if (t === "undefined") return { s: "undefined" };
    if (t === "boolean") return v;
    if (t === "number") return isFinite(v) ? v : { s: String(v) };
    if (t === "string") return v.length <= 200 ? v : v.slice(0, 200) + "\\u2026";
    if (t === "bigint") return { s: String(v) + "n" };
    if (t === "symbol") return { s: String(v) };
    if (t === "function") return { s: (/^class\\b/.test(Function.prototype.toString.call(v)) ? "class " : "function ") + (v.name || "anonymous") };
    var k = key(v);
    if (heap.has(k)) return { r: k };
    if (budget[0] <= 0) return { s: "\\u2026" };
    budget[0]--;
    heap.set(k, null);
    heap.set(k, body(v, heap, budget));
    return { r: k };
  }
  function body(v, heap, budget) {
    var e = function (x) { return enc(x, heap, budget); };
    if (Array.isArray(v) || ArrayBuffer.isView(v)) return { t: "list", v: Array.prototype.slice.call(v, 0, ITEMS).map(e), n: v.length };
    if (v instanceof Map) { var m = []; v.forEach(function (val, kk) { if (m.length < ITEMS) m.push([e(kk), e(val)]); }); return { t: "dict", c: "Map", v: m, n: v.size }; }
    if (v instanceof Set) { var s = []; v.forEach(function (x) { if (s.length < ITEMS) s.push(e(x)); }); return { t: "set", v: s, n: v.size }; }
    var keys = Object.keys(v);
    var has = function (x) { return Object.prototype.hasOwnProperty.call(v, x); };
    var only = function (allowed) { return keys.every(function (kk) { return allowed.indexOf(kk) >= 0; }); };
    if (has("val") && has("next") && only(["val", "next", "prev", "random"])) return { t: "node", v: e(v.val), next: e(v.next) };
    if (has("val") && has("left") && has("right") && only(["val", "left", "right", "next", "parent"])) return { t: "tree", v: e(v.val), l: e(v.left), r: e(v.right) };
    var proto = Object.getPrototypeOf(v);
    var pairs = function () { return keys.slice(0, ITEMS).map(function (kk) { return [kk, e(v[kk])]; }); };
    if (proto === Object.prototype || proto === null) return { t: "dict", c: "Object", v: pairs(), n: keys.length };
    var name = (v.constructor && v.constructor.name) || "Object";
    if (v instanceof Date || v instanceof RegExp || v instanceof Error) return { t: "other", c: name, s: String(v).slice(0, 80) };
    return { t: "obj", c: name, v: pairs() };
  }
  function vars(get) {
    var res = [], list;
    if (!get) return res;
    try { list = get(); } catch (_) { return res; }
    for (var i = 0; i < list.length; i++) {
      try {
        var val = list[i][1]();
        if (list[i][0] === "this" && (val === undefined || val === null || val === globalThis)) continue;
        res.push([list[i][0], val]);
      } catch (_) { /* not initialised yet */ }
    }
    return res;
  }
  function finish() {
    if (done) return;
    done = true;
    realWrite.call(process.stdout, ${JSON.stringify(TRACE_MARKER)} + '{"truncated":' + trunc + ',"steps":[' + parts.join(",") + ']}\\n');
  }
  function snap(ev, line, extra) {
    if (done) return;
    var heap = new Map(), budget = [OBJS], frames = [];
    var hidden = Math.max(0, stack.length - 30);
    for (var i = hidden; i < stack.length; i++) {
      var f = stack[i], loc = [], vs = vars(f.get);
      for (var j = 0; j < vs.length; j++) loc.push([vs[j][0], enc(vs[j][1], heap, budget)]);
      frames.push({ fn: f.fn, id: f.id, ln: f.ln, l: loc });
    }
    var step = { ln: line, ev: ev, f: frames, o: out };
    if (hidden) step.hid = hidden;
    if (extra && "rv" in extra) step.rv = enc(extra.rv, heap, budget);
    if (extra && extra.ex) step.ex = extra.ex;
    var delta = {}, any = false;
    heap.forEach(function (b, k) { var s = JSON.stringify(b); if (prev.get(k) !== s) { prev.set(k, s); delta[k] = b; any = true; } });
    if (any) step.h = delta;
    var part = JSON.stringify(step);
    parts.push(part); bytes += part.length;
    if (parts.length >= MAX || bytes >= MAXB) { trunc = true; finish(); process.exit(0); }
  }
  function top() { return stack[stack.length - 1]; }
  return {
    e: function (fn, line, get) { stack.push({ fn: fn, id: ++nf, ln: line, get: get }); snap("call", line); },
    s: function (line, get) { var f = top(); if (!f) return; f.ln = line; f.get = get; snap("line", line); },
    r: function (line, get, v) { var f = top(); if (f) { f.ln = line; f.get = get; snap("return", line, { rv: v }); } return v; },
    x: function (err) {
      var f = top();
      if (f) snap("exception", f.ln, { ex: (err && err.name ? err.name : "Error") + ": " + (err && err.message !== undefined ? err.message : String(err)) });
    },
    p: function () { stack.pop(); },
    end: finish,
  };
})();
process.on("exit", __vz.end);
`;
}
