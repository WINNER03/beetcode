// Visual debugger for Java and C++.
//
// Like JavaScript (jstracer.ts), these languages have no step hook we can attach from outside, so the
// user's code is instrumented. It is parsed with tree-sitter and small calls are spliced in, on the same
// lines, so line numbers (and compiler messages) do not move:
//
//   C++   { __vzn::Fr __vzf(name, line, VARS); try { ...body... } catch (...) { __vzn::ex(); throw; } }
//         __vzn::s(line, VARS);                     before each statement (unbraced bodies get { })
//         return __vzn::r(line, VARS, (value));
//         VARS = [&](__vzn::Enc& __e) { __e.v("i", i); ... }   reads the variables in scope right now
//   Java  { __Vz.e(name, line, NAMES, VALUES); try { ...body... } catch (Throwable t) { __Vz.x(t); throw t; } finally { __Vz.p(); } }
//         __Vz.s(line, NAMES, VALUES);   return __Vz.r(line, NAMES, VALUES, (value));
//         NAMES = new String[]{"i", ...}, VALUES = new Object[]{i, ...}
//
// Only variables that are declared and initialised at that point are listed, so the hooks always
// compile: C++ and Java both refuse to read a variable before it has a value. Comparator lambdas
// (no captures in C++, every lambda in Java) are not traced: they run hundreds of times.
//
// The recorders (cppTracerRuntime, javaTracerRuntime) write steps in the same format as the Python and
// JavaScript tracers (see tracer.ts), so the same player shows every language.
import { TRACE_MARKER, MAX_STEPS } from "./tracer.ts";

// deno-lint-ignore no-explicit-any
type TSNode = any;
type Insertion = { at: number; text: string; close: boolean; seq: number };

const q = (s: string) => JSON.stringify(s);
const lineOf = (n: TSNode) => n.startPosition.row + 1;
const named = (n: TSNode): TSNode[] => (n ? n.namedChildren.filter((c: TSNode) => c && c.type !== "comment") : []);
const field = (n: TSNode, f: string): TSNode => (n ? n.childForFieldName(f) : null);
const fields = (n: TSNode, f: string): TSNode[] => (n ? n.childrenForFieldName(f).filter(Boolean) : []);
const hasError = (n: TSNode) => (typeof n.hasError === "function" ? n.hasError() : n.hasError);
const uniq = (xs: string[]) => {
  // the innermost declaration wins, so keep the last occurrence of each name
  const seen = new Set<string>(), out: string[] = [];
  for (let i = xs.length - 1; i >= 0; i--) if (!seen.has(xs[i])) { seen.add(xs[i]); out.unshift(xs[i]); }
  return out;
};
const ok = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name) && !name.startsWith("__");

class Splicer {
  ins: Insertion[] = [];
  seq = 0;
  open(at: number, text: string) { this.ins.push({ at, text, close: false, seq: this.seq++ }); }
  close(at: number, text: string) { this.ins.push({ at, text, close: true, seq: this.seq++ }); }
  // At one offset: closing text before opening text; inner closes first, outer opens first.
  apply(code: string) {
    this.ins.sort((a, b) => a.at - b.at || (a.close === b.close ? (a.close ? b.seq - a.seq : a.seq - b.seq) : a.close ? -1 : 1));
    let out = "", pos = 0;
    for (const x of this.ins) { out += code.slice(pos, x.at) + x.text; pos = x.at; }
    return out + code.slice(pos);
  }
}

// =====================================================================================================
// C++
// =====================================================================================================
type CppCtx = { cls: string | null; self: boolean; rt: string | null };

/** The variable a declarator introduces (x, *x, &x, x[3], x = 1), or null (functions, [a, b]). */
function cppDeclName(d: TSNode): string | null {
  while (d) {
    if (d.type === "identifier" || d.type === "field_identifier") return d.text;
    if (d.type === "structured_binding_declarator" || d.type === "function_declarator") return null;
    d = field(d, "declarator") ?? named(d)[0];
  }
  return null;
}
const isVla = (d: TSNode): boolean => {
  for (let x = d; x; x = field(x, "declarator")) {
    if (x.type === "array_declarator") {
      const size = field(x, "size");
      if (size && size.type !== "number_literal") return true;
    }
  }
  return false;
};
const SCALAR_TYPES = new Set(["primitive_type", "sized_type_specifier"]);

/**
 * Expands the user's own one-line #define macros where they are used (FOR(i, n) -> for (...)), keeping
 * every line where it is, so the parser sees real C++. Strings, chars and comments are left alone.
 */
export function expandCppMacros(code: string): string {
  type Macro = { params: string[] | null; body: string };
  const macros = new Map<string, Macro>();
  const DEF = /^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)(\(([^)]*)\))?[ \t]*(.*)$/gm;
  for (const m of code.matchAll(DEF)) {
    if (m[4].endsWith("\\")) continue; // multi-line macros would move lines
    macros.set(m[1], { params: m[2] ? m[3].split(",").map((x) => x.trim()).filter(Boolean) : null, body: m[4].replace(/\/\/.*$/, "").trim() });
  }
  if (!macros.size) return code;
  const expand = (text: string, depth: number): string => {
    if (depth > 8) return text;
    let out = "", i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"' || ch === "'") { // a literal: copied as it is
        let j = i + 1;
        while (j < text.length && text[j] !== ch && text[j] !== "\n") j += text[j] === "\\" ? 2 : 1;
        out += text.slice(i, j + 1); i = j + 1; continue;
      }
      if (text.startsWith("//", i)) { const j = text.indexOf("\n", i); const e = j < 0 ? text.length : j; out += text.slice(i, e); i = e; continue; }
      if (text.startsWith("/*", i)) { const j = text.indexOf("*/", i + 2); const e = j < 0 ? text.length : j + 2; out += text.slice(i, e); i = e; continue; }
      const id = /^[A-Za-z_]\w*/.exec(text.slice(i, i + 80));
      if (!id || (i > 0 && /[\w.]/.test(text[i - 1]))) { out += ch; i++; continue; }
      const name = id[0], mac = macros.get(name);
      // the #define lines themselves stay as they are
      const lineStart = text.lastIndexOf("\n", i - 1) + 1;
      if (!mac || /^[ \t]*#/.test(text.slice(lineStart, i))) { out += name; i += name.length; continue; }
      if (!mac.params) { out += expand(mac.body, depth + 1); i += name.length; continue; }
      let j = i + name.length;
      while (text[j] === " " || text[j] === "\t") j++;
      if (text[j] !== "(") { out += name; i += name.length; continue; }
      const args: string[] = [];
      let level = 0, cur = "", k = j + 1;
      for (; k < text.length; k++) {
        const c = text[k];
        if (c === "\n") break; // only calls on one line, so no line moves
        if ("([{".includes(c)) level++;
        if (")]}".includes(c)) { if (level === 0) break; level--; }
        if (c === "," && level === 0) { args.push(cur); cur = ""; } else cur += c;
      }
      if (text[k] !== ")") { out += name; i += name.length; continue; }
      args.push(cur);
      const body = mac.body.replace(/[A-Za-z_]\w*/g, (w) => { const at = mac.params!.indexOf(w); return at >= 0 && at < args.length ? args[at].trim() : w; });
      out += expand(body, depth + 1); i = k + 1;
    }
    return out;
  };
  return expand(code, 0);
}

export function instrumentCpp(root: TSNode, code: string): string | null {
  const sp = new Splicer();
  let traced = 0;

  // ---- data members of every class, for `this`
  const classFields = new Map<string, string[]>();
  (function collect(n: TSNode) {
    if ((n.type === "class_specifier" || n.type === "struct_specifier") && field(n, "name") && field(n, "body")) {
      const out: string[] = [];
      for (const m of named(field(n, "body"))) {
        if (m.type !== "field_declaration") continue;
        if (m.namedChildren.some((c: TSNode) => c.type === "storage_class_specifier" && c.text === "static")) continue;
        for (const d of fields(m, "declarator")) {
          const name = cppDeclName(d);
          if (name && ok(name) && !isVla(d)) out.push(name);
        }
      }
      classFields.set(field(n, "name").text, out);
    }
    for (const c of named(n)) collect(c);
  })(root);

  function getter(visible: string[], ctx: CppCtx): string {
    const parts = uniq(visible).filter(ok).map((n) => `__e.v(${q(n)}, ${n});`);
    const f = ctx.self && ctx.cls ? classFields.get(ctx.cls) ?? [] : [];
    if (f.length) parts.push(`__e.self(${q(ctx.cls!)}, this, [&](__vzn::Enc& __e2) { ${f.map((x) => `__e2.v(${q(x)}, this->${x});`).join(" ")} });`);
    return parts.length ? `[&](__vzn::Enc& __e) { ${parts.join(" ")} }` : `[&](__vzn::Enc&) {}`;
  }

  // ---- top level: functions, classes, templates, namespaces
  function walkTop(n: TSNode, cls: string | null) {
    for (const c of named(n)) {
      switch (c.type) {
        case "function_definition": visitFunction(c, cls); break;
        case "template_declaration": case "linkage_specification": case "declaration_list": walkTop(c, cls); break;
        case "namespace_definition": walkTop(field(c, "body"), cls); break;
        case "class_specifier": case "struct_specifier": {
          const body = field(c, "body");
          if (body) walkTop(body, field(c, "name")?.text ?? null);
          break;
        }
        case "field_declaration": case "declaration": {
          // struct Node { ... } inside a declaration
          const t = field(c, "type");
          if (t && (t.type === "class_specifier" || t.type === "struct_specifier") && field(t, "body")) walkTop(field(t, "body"), field(t, "name")?.text ?? null);
          break;
        }
      }
    }
  }

  function visitFunction(fn: TSNode, cls: string | null) {
    const body = field(fn, "body");
    if (!body || body.type !== "compound_statement" || !named(body).length) return;
    let fd = field(fn, "declarator");
    let plain = true; // returns by value: `return {a, b};` can be rebuilt as Type{a, b}
    while (fd && fd.type !== "function_declarator") { plain = false; fd = field(fd, "declarator"); }
    if (!fd) return;
    const id = field(fd, "declarator");
    if (!id || id.type === "destructor_name") return;
    let name = id.text;
    if (id.type === "qualified_identifier") {
      const scope = field(id, "scope"), nm = field(id, "name");
      if (nm?.type === "destructor_name") return;
      cls = scope ? scope.text.replace(/<.*$/s, "").split("::").pop()! : cls;
      name = nm ? nm.text : name;
    }
    const isStatic = fn.namedChildren.some((c: TSNode) => c.type === "storage_class_specifier" && c.text === "static");
    const isCtor = !!cls && name === cls;
    let rt: string | null = null;
    if (plain && !isCtor) {
      rt = code.slice(fn.startIndex, fd.startIndex).replace(/^(\s*(static|inline|virtual|constexpr|explicit|friend)\b)+/, "").trim();
      if (!rt || /\bauto\b|decltype|\[\[/.test(rt)) rt = null;
    }
    const params = cppParams(field(fd, "parameters"));
    const ctx: CppCtx = { cls, self: !!cls && !isStatic && !isCtor, rt };
    traceBody(body, name, lineOf(id), params, ctx);
  }

  function cppParams(list: TSNode): string[] {
    const out: string[] = [];
    for (const p of named(list)) {
      const n = cppDeclName(field(p, "declarator"));
      if (n && ok(n)) out.push(n);
    }
    return out;
  }

  function traceBody(body: TSNode, name: string, line: number, params: string[], ctx: CppCtx) {
    if (hasError(body)) return; // the parser lost its way in here: leave this function as it is
    traced++;
    sp.open(body.startIndex + 1, `__vzn::Fr __vzf(${q(name)}, ${line}, ${getter(params, ctx)}); try {`);
    walkList(named(body), params, ctx, 0);
    sp.close(body.endIndex - 1, "} catch (...) { __vzn::ex(); throw; }");
  }

  // ---- expressions: only lambdas matter
  function visitExpr(n: TSNode, visible: string[], ctx: CppCtx | null, hint: string | null) {
    if (!n) return;
    if (n.type === "lambda_expression") return visitLambda(n, visible, ctx, hint);
    for (const c of named(n)) visitExpr(c, visible, ctx, null);
  }

  function visitLambda(n: TSNode, visible: string[], ctx: CppCtx | null, hint: string | null) {
    const body = field(n, "body");
    const caps = field(n, "captures");
    const capNodes = named(caps);
    const byDefault = capNodes.some((c: TSNode) => c.type === "lambda_default_capture");
    const explicit = capNodes.filter((c: TSNode) => c.type !== "lambda_default_capture").map((c: TSNode) => c.text.replace(/^[&*]\s*/, "").replace(/\s*=.*$/s, "").trim());
    const isArg = n.parent?.type === "argument_list";
    // comparators and other capture-less callbacks are called too often to be worth a step each
    if (!ctx || isArg || (!byDefault && !explicit.length) || !body || body.type !== "compound_statement" || !named(body).length) {
      if (body) walkList(named(body), [], null, 0);
      return;
    }
    const outer = byDefault ? visible : visible.filter((v) => explicit.includes(v));
    const self = ctx.self && (byDefault || explicit.includes("this"));
    const params = cppParams(field(field(n, "declarator"), "parameters"));
    traceBody(body, hint ?? "lambda", lineOf(n), [...outer, ...params], { cls: ctx.cls, self, rt: null });
  }

  // ---- statements
  /** Adds what a declaration statement declares; names without a value wait in `pending` until assigned. */
  function declare(s: TSNode, local: string[], pending: Set<string>) {
    const scalar = SCALAR_TYPES.has(field(s, "type")?.type);
    for (const d of fields(s, "declarator")) {
      if (d.type === "init_declarator") {
        const name = cppDeclName(field(d, "declarator"));
        const value = field(d, "value");
        if (!name || !ok(name) || isVla(d) || value?.type === "lambda_expression") continue;
        local.push(name);
      } else {
        const name = cppDeclName(d);
        if (!name || !ok(name) || isVla(d)) continue;
        if (scalar || d.type === "pointer_declarator") pending.add(name); // reading it now would be garbage
        else local.push(name); // class types are default-constructed
      }
    }
  }
  function declaredIn(n: TSNode): string[] {
    if (!n) return [];
    if (n.type === "declaration") { const l: string[] = []; declare(n, l, new Set()); return l; }
    return named(n).filter((c: TSNode) => c.type === "declaration").flatMap(declaredIn);
  }

  function walkList(list: TSNode[], visible: string[], ctx: CppCtx | null, sameLine: number) {
    const local = [...visible];
    const pending = new Set<string>();
    let last = sameLine;
    for (const s of list) {
      walkStatement(s, local, ctx, false, lineOf(s) === last);
      last = lineOf(s);
      if (s.type === "declaration") declare(s, local, pending);
      if (s.type === "expression_statement") {
        const e = named(s)[0];
        const left = e?.type === "assignment_expression" ? field(e, "left") : null;
        if (left?.type === "identifier" && pending.has(left.text)) { pending.delete(left.text); local.push(left.text); }
      }
    }
  }
  function walkBody(s: TSNode, visible: string[], ctx: CppCtx | null, sameLine = 0) {
    if (!s) return;
    if (s.type === "compound_statement") walkList(named(s), visible, ctx, sameLine);
    else walkStatement(s, visible, ctx, true, lineOf(s) === sameLine);
  }

  const NO_HOOK = new Set(["type_definition", "alias_declaration", "using_declaration", "static_assert_declaration",
    "namespace_alias_definition", "preproc_def", "preproc_function_def", "preproc_call", "preproc_if", "preproc_ifdef", "case_statement"]);

  function walkStatement(s: TSNode, visible: string[], ctx: CppCtx | null, wrap: boolean, noHook: boolean) {
    if (s.type === "compound_statement") return walkList(named(s), visible, ctx, 0);
    if (s.type === "case_statement") {
      // each case is its own list: what it declares is not initialised in the other cases
      const value = field(s, "value");
      return walkList(named(s).filter((c: TSNode) => !value || c.id !== value.id), visible, ctx, 0);
    }
    if (s.type === "labeled_statement") return walkStatement(named(s).slice(-1)[0], visible, ctx, true, false);
    if (s.type === "declaration" || s.type === "field_declaration") {
      const t = field(s, "type");
      if (t && (t.type === "class_specifier" || t.type === "struct_specifier") && field(t, "body")) {
        walkTop(field(t, "body"), field(t, "name")?.text ?? null); // a local struct: its own scope
        return;
      }
    }
    if (s.type === "class_specifier" || s.type === "struct_specifier") { if (field(s, "body")) walkTop(field(s, "body"), field(s, "name")?.text ?? null); return; }
    if (s.type === "function_definition") return visitFunction(s, null);
    const traced = ctx !== null && !NO_HOOK.has(s.type) && !s.type.startsWith("preproc");
    const line = lineOf(s);
    if (traced && wrap) sp.open(s.startIndex, "{");
    if (traced && !noHook) sp.open(s.startIndex, `__vzn::s(${line}, ${getter(visible, ctx!)});`);
    switch (s.type) {
      case "if_statement": {
        const cond = field(s, "condition");
        const v2 = [...visible, ...declaredIn(cond), ...(field(cond, "value")?.type === "declaration" ? declaredIn(field(cond, "value")) : [])];
        visitExpr(cond, visible, ctx, null);
        walkBody(field(s, "consequence"), v2, ctx, line);
        const alt = field(s, "alternative");
        if (alt) walkBody(alt.type === "else_clause" ? named(alt)[0] : alt, v2, ctx, line);
        break;
      }
      case "for_statement": {
        const init = field(s, "initializer");
        const v2 = [...visible, ...declaredIn(init)];
        for (const k of ["initializer", "condition", "update"]) visitExpr(field(s, k), v2, ctx, null);
        walkBody(field(s, "body"), v2, ctx);
        break;
      }
      case "for_range_loop": {
        const name = cppDeclName(field(s, "declarator"));
        visitExpr(field(s, "right"), visible, ctx, null);
        walkBody(field(s, "body"), name && ok(name) ? [...visible, name] : visible, ctx);
        break;
      }
      case "while_statement": {
        const cond = field(s, "condition");
        visitExpr(cond, visible, ctx, null);
        walkBody(field(s, "body"), [...visible, ...declaredIn(cond)], ctx);
        break;
      }
      case "do_statement": walkBody(field(s, "body"), visible, ctx); visitExpr(field(s, "condition"), visible, ctx, null); break;
      case "switch_statement": visitExpr(field(s, "condition"), visible, ctx, null); walkBody(field(s, "body"), visible, ctx); break;
      case "return_statement": {
        const arg = named(s)[0];
        if (traced) {
          const g = getter(visible, ctx!);
          if (!arg) sp.open(s.startIndex + 6, ` __vzn::r0(${line}, ${g})`);
          else if (arg.type === "initializer_list") {
            if (ctx!.rt) { sp.open(arg.startIndex, `__vzn::r(${line}, ${g}, ${ctx!.rt}`); sp.close(arg.endIndex, ")"); }
            else sp.open(s.startIndex, `__vzn::rn(${line}, ${g}); `);
          } else { sp.open(arg.startIndex, `__vzn::r(${line}, ${g}, (`); sp.close(arg.endIndex, "))"); }
        }
        visitExpr(arg, visible, ctx, null);
        break;
      }
      case "try_statement": {
        walkBody(field(s, "body"), visible, ctx);
        for (const c of named(s)) if (c.type === "catch_clause") walkBody(field(c, "body"), [...visible, ...cppParams(field(c, "parameters"))], ctx);
        break;
      }
      case "declaration":
        for (const d of fields(s, "declarator")) {
          if (d.type === "init_declarator") visitExpr(field(d, "value"), visible, ctx, cppDeclName(field(d, "declarator")));
          else visitExpr(d, visible, ctx, null);
        }
        break;
      case "expression_statement": {
        const e = named(s)[0];
        if (e?.type === "assignment_expression") visitExpr(field(e, "right"), visible, ctx, field(e, "left")?.type === "identifier" ? field(e, "left").text : null);
        else visitExpr(e, visible, ctx, null);
        break;
      }
      default: for (const c of named(s)) visitExpr(c, visible, ctx, null);
    }
    if (traced && wrap) sp.close(s.endIndex, "}");
  }

  walkTop(root, null);
  return traced ? sp.apply(code) : null;
}

// =====================================================================================================
// Java
// =====================================================================================================
type JavaCtx = { self: boolean };

export function instrumentJava(root: TSNode, code: string): string | null {
  const sp = new Splicer();
  let traced = 0;

  const isStatic = (n: TSNode) => named(n).some((c: TSNode) => c.type === "modifiers" && /\bstatic\b/.test(c.text));
  function hook(visible: string[], ctx: JavaCtx): string {
    const names = uniq(visible).filter(ok);
    if (ctx.self) names.push("this");
    return names.length ? `new String[]{${names.map(q).join(", ")}}, new Object[]{${names.join(", ")}}` : "null, null";
  }

  function walkClassBody(body: TSNode) {
    if (!body) return;
    for (const m of named(body)) {
      switch (m.type) {
        case "method_declaration": {
          const b = field(m, "body");
          if (b) traceBody(b, field(m, "name").text, lineOf(field(m, "name")), javaParams(field(m, "parameters")), { self: !isStatic(m) }, null);
          break;
        }
        case "constructor_declaration": {
          const b = field(m, "body");
          const first = named(b)[0];
          const call = first?.type === "explicit_constructor_invocation" ? first : null;
          traceBody(b, field(m, "name").text, lineOf(field(m, "name")), javaParams(field(m, "parameters")), { self: true }, call);
          break;
        }
        case "class_declaration": case "interface_declaration": case "enum_declaration": case "record_declaration":
          walkClassBody(field(m, "body"));
          break;
        case "enum_body_declarations": walkClassBody(m); break;
      }
    }
  }

  function javaParams(list: TSNode): string[] {
    const out: string[] = [];
    for (const p of named(list)) {
      if (p.type === "formal_parameter") out.push(field(p, "name")?.text);
      else if (p.type === "spread_parameter") { const d = named(p).find((c: TSNode) => c.type === "variable_declarator"); if (d) out.push(field(d, "name")?.text); }
    }
    return out.filter((n) => n && ok(n));
  }

  function traceBody(body: TSNode, name: string, line: number, params: string[], ctx: JavaCtx, ctorCall: TSNode) {
    const stmts = named(body).filter((c: TSNode) => !ctorCall || c.id !== ctorCall.id);
    if (!stmts.length || hasError(body)) return;
    traced++;
    sp.open(ctorCall ? ctorCall.endIndex : body.startIndex + 1, ` __Vz.e(${q(name)}, ${line}, ${hook(params, ctx)}); try {`);
    walkList(stmts, params, ctx);
    sp.close(body.endIndex - 1, "} catch (Throwable __vzE) { __Vz.x(__vzE); throw __vzE; } finally { __Vz.p(); }");
  }

  // lambdas and anonymous classes are not traced (mostly comparators); local classes are, in their own scope
  function visitExpr(n: TSNode) {
    if (!n || n.type === "lambda_expression") return;
    if (n.type === "class_body") return; // anonymous classes: mostly comparators, like lambdas
    for (const c of named(n)) visitExpr(c);
  }

  function declare(s: TSNode, local: string[], pending: Set<string>) {
    for (const d of fields(s, "declarator")) {
      const name = field(d, "name")?.text;
      if (!name || !ok(name)) continue;
      if (field(d, "value")) local.push(name); else pending.add(name);
    }
  }
  const declaredIn = (n: TSNode): string[] => {
    if (n?.type !== "local_variable_declaration") return [];
    const l: string[] = []; declare(n, l, new Set()); return l;
  };

  function walkList(list: TSNode[], visible: string[], ctx: JavaCtx | null, sameLine = 0) {
    const local = [...visible];
    const pending = new Set<string>();
    let last = sameLine;
    for (const s of list) {
      walkStatement(s, local, ctx, false, lineOf(s) === last);
      last = lineOf(s);
      if (s.type === "local_variable_declaration") declare(s, local, pending);
      if (s.type === "expression_statement") {
        const e = named(s)[0];
        const left = e?.type === "assignment_expression" ? field(e, "left") : null;
        if (left?.type === "identifier" && pending.has(left.text)) { pending.delete(left.text); local.push(left.text); }
      }
    }
  }
  function walkBody(s: TSNode, visible: string[], ctx: JavaCtx | null, sameLine = 0) {
    if (!s) return;
    if (s.type === "block") walkList(named(s), visible, ctx, sameLine);
    else walkStatement(s, visible, ctx, true, lineOf(s) === sameLine);
  }

  function walkStatement(s: TSNode, visible: string[], ctx: JavaCtx | null, wrap: boolean, noHook: boolean) {
    if (s.type === "block") return walkList(named(s), visible, ctx);
    if (s.type === "class_declaration" || s.type === "record_declaration" || s.type === "interface_declaration" || s.type === "enum_declaration") return walkClassBody(field(s, "body"));
    if (s.type === "labeled_statement") return walkStatement(named(s).slice(-1)[0], visible, ctx, true, false);
    if (s.type === "explicit_constructor_invocation") return;
    const traced = ctx !== null;
    const line = lineOf(s);
    if (traced && wrap) sp.open(s.startIndex, "{");
    if (traced && !noHook) sp.open(s.startIndex, `__Vz.s(${line}, ${hook(visible, ctx!)});`);
    switch (s.type) {
      case "if_statement":
        visitExpr(field(s, "condition"));
        walkBody(field(s, "consequence"), visible, ctx, line);
        walkBody(field(s, "alternative"), visible, ctx, line);
        break;
      case "for_statement": {
        const inits = fields(s, "init");
        const v2 = [...visible, ...inits.flatMap(declaredIn)];
        inits.forEach(visitExpr); visitExpr(field(s, "condition")); fields(s, "update").forEach(visitExpr);
        walkBody(field(s, "body"), v2, ctx);
        break;
      }
      case "enhanced_for_statement": {
        const name = field(s, "name")?.text;
        visitExpr(field(s, "value"));
        walkBody(field(s, "body"), name && ok(name) ? [...visible, name] : visible, ctx);
        break;
      }
      case "while_statement": visitExpr(field(s, "condition")); walkBody(field(s, "body"), visible, ctx); break;
      case "do_statement": walkBody(field(s, "body"), visible, ctx); visitExpr(field(s, "condition")); break;
      case "switch_expression": case "switch_statement": {
        visitExpr(field(s, "condition"));
        for (const g of named(field(s, "body"))) {
          if (g.type === "switch_block_statement_group") walkList(named(g).filter((c: TSNode) => c.type !== "switch_label"), visible, ctx);
          else if (g.type === "switch_rule") for (const c of named(g)) if (c.type === "block") walkList(named(c), visible, ctx); else if (c.type !== "switch_label") visitExpr(c);
        }
        break;
      }
      case "return_statement": {
        const arg = named(s)[0];
        if (traced) {
          if (arg) { sp.open(arg.startIndex, `__Vz.r(${line}, ${hook(visible, ctx!)}, (`); sp.close(arg.endIndex, "))"); }
          else sp.open(s.startIndex, `__Vz.r0(${line}, ${hook(visible, ctx!)}); `);
        }
        visitExpr(arg);
        break;
      }
      case "try_statement": case "try_with_resources_statement": {
        const res = field(s, "resources");
        const v2 = [...visible, ...named(res).map((r: TSNode) => field(r, "name")?.text).filter((n: string) => n && ok(n))];
        named(res).forEach(visitExpr);
        walkBody(field(s, "body"), v2, ctx);
        for (const c of named(s)) {
          if (c.type === "catch_clause") {
            const p = named(c).find((x: TSNode) => x.type === "catch_formal_parameter");
            const pn = field(p, "name")?.text;
            walkBody(field(c, "body"), pn && ok(pn) ? [...visible, pn] : visible, ctx);
          } else if (c.type === "finally_clause") walkBody(named(c)[0], visible, ctx);
        }
        break;
      }
      case "synchronized_statement": walkBody(field(s, "body") ?? named(s).slice(-1)[0], visible, ctx); break;
      default: for (const c of named(s)) visitExpr(c);
    }
    if (traced && wrap) sp.close(s.endIndex, "}");
  }

  for (const c of named(root)) {
    if (c.type === "class_declaration" || c.type === "interface_declaration" || c.type === "enum_declaration" || c.type === "record_declaration") walkClassBody(field(c, "body"));
  }
  return traced ? sp.apply(code) : null;
}

// =====================================================================================================
// Recorders
// =====================================================================================================

/** C++17 (GCC 9). Goes right after the prelude, before the user's code, which calls into it. */
export function cppTracerRuntime(): string {
  return String.raw`
// ---- Beetcode visual debugger ----
#include <cxxabi.h>
#include <csignal>
#include <csetjmp>
#include <unistd.h>
namespace __vzn {
using namespace std;
static const int MAX = ${MAX_STEPS}, ITEMS = 60, OBJS = 400, SHOW = 30;
static const size_t MAXB = 700000;
struct Frame { const char* fn; int id; int ln; string loc; };
// heap-allocated and never freed, so nothing is destroyed before the trace is written at exit
static vector<Frame>& stk = *new vector<Frame>();
static vector<string>& parts = *new vector<string>();
static unordered_map<int, string>& prevh = *new unordered_map<int, string>();
static map<pair<const void*, size_t>, int>& ids = *new map<pair<const void*, size_t>, int>();
static size_t bytes = 0; static bool trunc = false, done = false; static int nf = 0, nid = 0, inEnc = 0;
static long long outn = 0; static streambuf* realbuf = nullptr; static string lastEx; static sigjmp_buf encJmp;
static exception_ptr lastPtr;
struct CountBuf : streambuf {
  int overflow(int c) override { if (c == EOF) return 0; outn++; return realbuf->sputc((char)c); }
  streamsize xsputn(const char* s, streamsize k) override { outn += k; return realbuf->sputn(s, k); }
  int sync() override { return realbuf->pubsync(); }
};
static CountBuf& cbuf = *new CountBuf();
static void watch() { if (cout.rdbuf() != &cbuf) { realbuf = cout.rdbuf(); cout.rdbuf(&cbuf); } }

static void jstr(string& o, const string& s) {
  o += '"'; size_t k = 0;
  for (unsigned char ch : s) {
    if (++k > 200) { o += "…"; break; }
    if (ch == '"') o += "\\\""; else if (ch == '\\') o += "\\\\";
    else if (ch < 0x20) { char b[8]; snprintf(b, sizeof b, "\\u%04x", ch); o += b; } else o += (char)ch;
  }
  o += '"';
}
static string demangle(const type_info& ti) { int st = 0; char* d = abi::__cxa_demangle(ti.name(), nullptr, nullptr, &st); string s = d ? d : ti.name(); free(d); return s; }
static string shortName(const type_info& ti) {
  string s = demangle(ti);
  if (s.find("lambda") != string::npos || s.rfind("std::function", 0) == 0) return "function";
  if (s.find("iterator") != string::npos) return "iterator";
  size_t lt = s.find('<'); if (lt != string::npos) s = s.substr(0, lt);
  size_t c = s.rfind("::"); if (c != string::npos) s = s.substr(c + 2);
  return s;
}
template<class T, class = void> struct has_begin : false_type {};
template<class T> struct has_begin<T, void_t<decltype(std::begin(declval<const T&>()))>> : true_type {};
template<class T, class = void> struct has_mapped : false_type {};
template<class T> struct has_mapped<T, void_t<typename T::mapped_type>> : true_type {};
template<class T, class = void> struct has_key : false_type {};
template<class T> struct has_key<T, void_t<typename T::key_type>> : true_type {};
template<class T, class = void> struct is_adapter : false_type {};
template<class T> struct is_adapter<T, void_t<typename T::container_type>> : true_type {};
template<class T> struct is_pair : false_type {};
template<class A, class B> struct is_pair<pair<A, B>> : true_type {};
template<class T> struct is_tuple : false_type {};
template<class... A> struct is_tuple<tuple<A...>> : true_type {};
template<class A> const typename A::container_type& under(const A& a) {
  struct H : A { static const typename A::container_type& get(const A& x) { return x.*(&H::c); } };
  return H::get(a);
}

struct Enc {
  map<int, string> heap; int budget = OBJS; string loc; bool first = true; string rv; bool hasRv = false;
  vector<int> added; // ids first seen in this step, so a value that faults can be taken back out
  // Reads one value. A bad pointer in the user's data (freed node, garbage) faults inside val(): the
  // signal handler jumps back here and the value shows as "?" instead of crashing the program.
  template<class T> string safe(const T& x) {
    string* o = new string(); size_t mark = added.size();
    sigjmp_buf saved; memcpy(saved, encJmp, sizeof saved);
    inEnc++;
    if (sigsetjmp(encJmp, 1) == 0) val(*o, x);
    else { *o = "{\"s\":\"?\"}"; for (size_t i = mark; i < added.size(); i++) heap.erase(added[i]); added.resize(mark); }
    inEnc--;
    memcpy(encJmp, saved, sizeof saved);
    string res = *o; delete o; return res;
  }
  // An id per (address, type): a struct and its first member share an address.
  int ref(const void* p, const type_info& ti, bool& fresh) {
    auto key = make_pair(p, ti.hash_code());
    auto it = ids.find(key); int id;
    if (it == ids.end()) { id = ++nid; ids[key] = id; } else id = it->second;
    fresh = !heap.count(id);
    if (fresh) { if (budget <= 0) return -1; budget--; heap[id] = "null"; added.push_back(id); }
    return id;
  }
  static void refJson(string& o, int id) { o += "{\"r\":"; o += to_string(id); o += '}'; }
  template<class T> void v(const char* name, const T& x) {
    string o = safe(x);
    if (!first) loc += ','; first = false;
    loc += "[\""; loc += name; loc += "\","; loc += o; loc += ']';
  }
  template<class F> void self(const char* cls, const void* p, F fieldsOf) {
    bool fresh; int id = ref(p, typeid(Enc), fresh);
    if (id < 0) return;
    if (fresh) {
      string saved = loc; bool sf = first; loc = ""; first = true;
      fieldsOf(*this);
      string body = "{\"t\":\"obj\",\"c\":"; jstr(body, cls); body += ",\"v\":[" + loc + "]}";
      heap[id] = body; loc = saved; first = sf;
    }
    string o; refJson(o, id);
    if (!first) loc += ','; first = false;
    loc += "[\"this\"," + o + "]";
  }
  template<class T> void num(string& o, T x) {
    if constexpr (is_floating_point<T>::value) {
      if (std::isnan(x) || std::isinf(x)) { o += std::isnan(x) ? "{\"s\":\"nan\"}" : x > 0 ? "{\"s\":\"inf\"}" : "{\"s\":\"-inf\"}"; return; }
      char b[40]; snprintf(b, sizeof b, "%.15g", (double)x); o += b;
    } else if constexpr (is_signed<T>::value) o += to_string((long long)x);
    else o += to_string((unsigned long long)x);
  }
  template<class C> void items(string& o, const C& c, size_t& n) {
    o += '['; n = 0;
    for (const auto& x : c) { if (n < (size_t)ITEMS) { if (n) o += ','; val(o, x); } n++; }
    o += ']';
  }
  template<class T> void val(string& o, const T& x) {
    typedef typename remove_cv<typename remove_reference<T>::type>::type D;
    if constexpr (is_same<D, bool>::value || is_same<D, vector<bool>::reference>::value) o += bool(x) ? "true" : "false";
    else if constexpr (is_same<D, char>::value) jstr(o, string(1, x));
    else if constexpr (is_arithmetic<D>::value) num(o, x);
    else if constexpr (is_enum<D>::value) num(o, (long long)x);
    else if constexpr (is_same<D, string>::value) jstr(o, x);
    else if constexpr (is_same<D, const char*>::value || is_same<D, char*>::value) { if (x) jstr(o, x); else o += "null"; }
    else if constexpr (is_same<D, nullptr_t>::value) o += "null";
    else if constexpr (is_pointer<D>::value) ptr(o, x);
    else if constexpr (is_array<D>::value) seq(o, &x, typeid(D), x, "list", "array");
    else if constexpr (is_pair<D>::value) {
      bool fresh; int id = ref(&x, typeid(D), fresh);
      if (id < 0) { o += "{\"s\":\"…\"}"; return; }
      if (fresh) { string b = "{\"t\":\"tuple\",\"c\":\"pair\",\"v\":["; val(b, x.first); b += ','; val(b, x.second); b += "],\"n\":2}"; heap[id] = b; }
      refJson(o, id);
    }
    else if constexpr (is_tuple<D>::value) {
      bool fresh; int id = ref(&x, typeid(D), fresh);
      if (id < 0) { o += "{\"s\":\"…\"}"; return; }
      if (fresh) {
        string b = "{\"t\":\"tuple\",\"c\":\"tuple\",\"v\":["; bool f = true;
        apply([&](const auto&... e) { ((b += f ? "" : ",", f = false, val(b, e)), ...); }, x);
        b += "],\"n\":" + to_string(tuple_size<D>::value) + "}"; heap[id] = b;
      }
      refJson(o, id);
    }
    else if constexpr (is_adapter<D>::value) {
      string nm = shortName(typeid(D));
      seq(o, &x, typeid(D), under(x), nm == "queue" ? "deque" : "list", nm);
    }
    else if constexpr (has_begin<D>::value && has_mapped<D>::value) {
      bool fresh; int id = ref(&x, typeid(D), fresh);
      if (id < 0) { o += "{\"s\":\"…\"}"; return; }
      if (fresh) {
        string b = "{\"t\":\"dict\",\"c\":"; jstr(b, shortName(typeid(D))); b += ",\"v\":["; size_t n = 0;
        for (const auto& kv : x) { if (n < (size_t)ITEMS) { if (n) b += ','; b += '['; val(b, kv.first); b += ','; val(b, kv.second); b += ']'; } n++; }
        b += "],\"n\":" + to_string(n) + "}"; heap[id] = b;
      }
      refJson(o, id);
    }
    else if constexpr (has_begin<D>::value && has_key<D>::value) seq(o, &x, typeid(D), x, "set", shortName(typeid(D)));
    else if constexpr (has_begin<D>::value) seq(o, &x, typeid(D), x, "list", shortName(typeid(D)));
    else { o += "{\"s\":"; jstr(o, shortName(typeid(D))); o += '}'; }
  }
  template<class C> void seq(string& o, const void* p, const type_info& ti, const C& c, const char* t, const string& cls) {
    bool fresh; int id = ref(p, ti, fresh);
    if (id < 0) { o += "{\"s\":\"…\"}"; return; }
    if (fresh) {
      string b = "{\"t\":\""; b += t; b += "\",\"c\":"; jstr(b, cls); b += ",\"v\":"; size_t n;
      items(b, c, n); b += ",\"n\":" + to_string(n) + "}"; heap[id] = b;
    }
    refJson(o, id);
  }
  template<class P> void ptr(string& o, P p) {
    typedef typename remove_cv<typename remove_pointer<P>::type>::type E;
    if (!p) { o += "null"; return; }
    if constexpr (is_same<E, ListNode>::value || is_same<E, TreeNode>::value) {
      bool fresh; int id = ref(p, typeid(E), fresh);
      if (id < 0) { o += "{\"s\":\"…\"}"; return; }
      if (fresh) {
        string b;
        if constexpr (is_same<E, ListNode>::value) { b = "{\"t\":\"node\",\"v\":"; val(b, p->val); b += ",\"next\":"; val(b, p->next); b += '}'; }
        else { b = "{\"t\":\"tree\",\"v\":"; val(b, p->val); b += ",\"l\":"; val(b, p->left); b += ",\"r\":"; val(b, p->right); b += '}'; }
        heap[id] = b;
      }
      refJson(o, id);
    } else if constexpr (is_same<E, char>::value) { jstr(o, p); }
    else { o += "{\"s\":"; jstr(o, shortName(typeid(E)) + "*"); o += '}'; }
  }
};

static void finish() {
  if (done) return;
  done = true;
  cout.flush(); fflush(stdout);
  streambuf* w = realbuf ? realbuf : cout.rdbuf();
  string head = string(${JSON.stringify(TRACE_MARKER)}) + "{\"truncated\":" + (trunc ? "true" : "false") + ",\"steps\":[";
  w->sputn(head.data(), head.size());
  for (size_t i = 0; i < parts.size(); i++) { if (i) w->sputc(','); w->sputn(parts[i].data(), parts[i].size()); }
  w->sputn("]}\n", 3); w->pubsync(); fflush(stdout);
}
static void push(string step) {
  parts.push_back(step); bytes += step.size();
  if ((int)parts.size() >= MAX || bytes >= MAXB) { trunc = true; finish(); _exit(0); }
}
// Callers show the variables of their own last step; only the running frame is read again.
static string framesJson() {
  string f = "["; size_t from = stk.size() > (size_t)SHOW ? stk.size() - SHOW : 0;
  for (size_t i = from; i < stk.size(); i++) {
    if (i > from) f += ',';
    f += "{\"fn\":"; jstr(f, stk[i].fn); f += ",\"id\":" + to_string(stk[i].id) + ",\"ln\":" + to_string(stk[i].ln) + ",\"l\":[" + stk[i].loc + "]}";
  }
  return f + "]";
}
static void emit(const char* ev, int ln, const string& rv, const string& ex, const string& heapDelta) {
  string s = "{\"ln\":" + to_string(ln) + ",\"ev\":\"" + ev + "\",\"f\":" + framesJson() + ",\"o\":" + to_string(outn);
  if (stk.size() > (size_t)SHOW) s += ",\"hid\":" + to_string(stk.size() - SHOW);
  if (!rv.empty()) s += ",\"rv\":" + rv;
  if (!ex.empty()) { s += ",\"ex\":"; jstr(s, ex); }
  if (!heapDelta.empty()) s += ",\"h\":{" + heapDelta + "}";
  push(s + "}");
}
static void onSignal(int sig) {
  if (inEnc) siglongjmp(encJmp, 1); // a dangling pointer while reading values: skip them
  signal(sig, SIG_DFL);
  if (!done && !stk.empty() && lastEx.empty()) {
    lastEx = sig == SIGSEGV ? "Segmentation fault (invalid memory access)" : sig == SIGFPE ? "Arithmetic error (division by zero?)" : "Aborted";
    emit("exception", stk.back().ln, "", lastEx, "");
  }
  finish();
  raise(sig);
}
struct Init {
  Init() {
    watch();
    static char alt[1 << 16]; stack_t ss; ss.ss_sp = alt; ss.ss_size = sizeof alt; ss.ss_flags = 0; sigaltstack(&ss, nullptr);
    struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = onSignal; sa.sa_flags = SA_ONSTACK | SA_NODEFER;
    sigaction(SIGSEGV, &sa, nullptr); sigaction(SIGFPE, &sa, nullptr); sigaction(SIGABRT, &sa, nullptr); sigaction(SIGBUS, &sa, nullptr);
    atexit(finish);
  }
};
static Init init;
template<class G> static void snap(const char* ev, int ln, G& get, bool wantRv) {
  if (done) return;
  watch();
  Frame& top = stk.back(); top.ln = ln;
  Enc e;
  get(e);
  top.loc = e.loc;
  string delta;
  for (auto& kv : e.heap) {
    auto it = prevh.find(kv.first);
    if (it != prevh.end() && it->second == kv.second) continue;
    prevh[kv.first] = kv.second;
    if (!delta.empty()) delta += ',';
    delta += "\"" + to_string(kv.first) + "\":" + kv.second;
  }
  emit(ev, ln, wantRv ? (e.hasRv ? e.rv : string("null")) : string(), "", delta);
}
struct Fr {
  template<class G> Fr(const char* fn, int ln, G get) { stk.push_back(Frame{fn, ++nf, ln, ""}); snap("call", ln, get, false); }
  ~Fr() { stk.pop_back(); }
};
template<class G> static void s(int ln, G get) { if (!stk.empty()) snap("line", ln, get, false); }
// the return value is encoded together with the variables, so it joins the same heap
template<class G, class T> static T&& r(int ln, G get, T&& v) {
  typedef typename remove_cv<typename remove_reference<T>::type>::type D;
  // load numbers and pointers now: "return p->next;" with a null p must crash here, in the user's line
  if constexpr (is_arithmetic<D>::value || is_pointer<D>::value) { volatile D tmp = v; (void)tmp; }
  if (!stk.empty()) { auto g = [&](Enc& e) { get(e); e.rv = e.safe(v); e.hasRv = true; }; snap("return", ln, g, true); }
  return std::forward<T>(v);
}
template<class G> static void r0(int ln, G get) { if (!stk.empty()) { auto g = [&](Enc& e) { get(e); e.rv = "null"; e.hasRv = true; }; snap("return", ln, g, true); } }
template<class G> static void rn(int ln, G get) { if (!stk.empty()) { auto g = [&](Enc& e) { get(e); e.rv = "{\"s\":\"…\"}"; e.hasRv = true; }; snap("return", ln, g, true); } }
// Once per exception, where it was thrown: the frame's variables are already gone, so the last ones stand.
static void ex() {
  exception_ptr p = current_exception();
  if (done || stk.empty() || p == lastPtr) return;
  lastPtr = p;
  string msg;
  try { rethrow_exception(p); }
  catch (const exception& e) { msg = shortName(typeid(e)) + ": " + e.what(); }
  catch (...) { msg = "exception"; }
  lastEx = msg;
  emit("exception", stk.back().ln, "", msg, "");
}
}
`;
}

/** Java 13. A package-private class placed after the user's code; it rewires System.out to count output. */
export function javaTracerRuntime(): string {
  return String.raw`
// ---- Beetcode visual debugger ----
@SuppressWarnings({"unchecked", "rawtypes"})
class __Vz {
    static final int MAX = ${MAX_STEPS}, MAXB = 700000, ITEMS = 60, OBJS = 400, SHOW = 30;
    static final java.io.PrintStream REAL = System.out;
    static long out = 0;
    static final ArrayList<String> parts = new ArrayList<>();
    static long bytes = 0; static boolean trunc = false, done = false;
    static final IdentityHashMap<Object, Integer> ids = new IdentityHashMap<>();
    static final HashMap<Integer, String> prev = new HashMap<>();
    static int nid = 0, nf = 0;
    static Throwable lastEx = null;
    static final class F { String fn; int id, ln; String[] names; Object[] vals; }
    static final ArrayList<F> stack = new ArrayList<>();
    static {
        System.setOut(new java.io.PrintStream(new java.io.OutputStream() {
            public void write(int b) { out++; REAL.write(b); }
            public void write(byte[] b, int off, int len) { out += len; REAL.write(b, off, len); }
            public void flush() { REAL.flush(); }
        }, true));
        Runtime.getRuntime().addShutdownHook(new Thread(__Vz::finish));
    }
    static synchronized void finish() {
        if (done) return;
        done = true;
        System.out.flush();
        StringBuilder sb = new StringBuilder(${JSON.stringify(TRACE_MARKER)});
        sb.append("{\"truncated\":").append(trunc).append(",\"steps\":[");
        for (int i = 0; i < parts.size(); i++) { if (i > 0) sb.append(','); sb.append(parts.get(i)); }
        sb.append("]}\n");
        REAL.print(sb); REAL.flush();
    }

    // ---- values
    static LinkedHashMap<Integer, String> heap; static int budget;
    static void str(String s, StringBuilder o) {
        if (s.length() > 200) s = s.substring(0, 200) + "…";
        __B.str(s, o);
    }
    static void val(Object v, StringBuilder o) {
        if (v == null) { o.append("null"); return; }
        if (v instanceof Boolean) { o.append(v.toString()); return; }
        if (v instanceof Character) { str(v.toString(), o); return; }
        if (v instanceof Double || v instanceof Float) {
            double d = ((Number) v).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) { o.append("{\"s\":"); str(String.valueOf(d), o); o.append('}'); }
            else o.append(d == Math.rint(d) && Math.abs(d) < 1e15 ? String.valueOf((long) d) + ".0" : String.valueOf(d));
            return;
        }
        if (v instanceof Integer || v instanceof Long || v instanceof Short || v instanceof Byte) { o.append(v.toString()); return; }
        if (v instanceof Number) { o.append("{\"s\":"); str(v.toString(), o); o.append('}'); return; }
        if (v instanceof String) { str((String) v, o); return; }
        if (v instanceof Enum) { o.append("{\"s\":"); str(((Enum) v).name(), o); o.append('}'); return; }
        Class<?> c = v.getClass();
        if (c.getName().contains("$$Lambda")) { o.append("{\"s\":\"lambda\"}"); return; }
        Integer id = ids.get(v);
        if (id == null) { id = ++nid; ids.put(v, id); }
        if (!heap.containsKey(id)) {
            if (budget <= 0) { o.append("{\"s\":\"…\"}"); return; }
            budget--;
            heap.put(id, "null");
            StringBuilder b = new StringBuilder();
            body(v, c, b);
            heap.put(id, b.toString());
        }
        o.append("{\"r\":").append(id).append('}');
    }
    static void seq(String t, String cls, Iterable<?> it, int n, StringBuilder b) {
        b.append("{\"t\":\"").append(t).append("\",\"c\":"); str(cls, b); b.append(",\"v\":[");
        int k = 0;
        for (Object x : it) { if (k >= ITEMS) break; if (k++ > 0) b.append(','); val(x, b); }
        b.append("],\"n\":").append(n).append('}');
    }
    static List<java.lang.reflect.Field> fieldsOf(Class<?> c) {
        List<java.lang.reflect.Field> out = new ArrayList<>();
        for (Class<?> k = c; k != null && k != Object.class; k = k.getSuperclass())
            for (java.lang.reflect.Field f : k.getDeclaredFields())
                if (!java.lang.reflect.Modifier.isStatic(f.getModifiers()) && !f.isSynthetic()) out.add(f);
        return out;
    }
    static Object get(java.lang.reflect.Field f, Object v) { try { f.setAccessible(true); return f.get(v); } catch (Throwable e) { return null; } }
    static void body(Object v, Class<?> c, StringBuilder b) {
        if (v instanceof ListNode) { ListNode n = (ListNode) v; b.append("{\"t\":\"node\",\"v\":"); val(n.val, b); b.append(",\"next\":"); val(n.next, b); b.append('}'); return; }
        if (v instanceof TreeNode) { TreeNode n = (TreeNode) v; b.append("{\"t\":\"tree\",\"v\":"); val(n.val, b); b.append(",\"l\":"); val(n.left, b); b.append(",\"r\":"); val(n.right, b); b.append('}'); return; }
        if (c.isArray()) {
            int n = java.lang.reflect.Array.getLength(v);
            List<Object> xs = new ArrayList<>();
            for (int k = 0; k < Math.min(n, ITEMS); k++) xs.add(java.lang.reflect.Array.get(v, k));
            seq("list", c.getSimpleName(), xs, n, b); return;
        }
        if (v instanceof Map) {
            Map<?, ?> m = (Map<?, ?>) v;
            b.append("{\"t\":\"dict\",\"c\":"); str(c.getSimpleName(), b); b.append(",\"v\":[");
            int k = 0;
            for (Map.Entry<?, ?> e : m.entrySet()) { if (k >= ITEMS) break; if (k++ > 0) b.append(','); b.append('['); val(e.getKey(), b); b.append(','); val(e.getValue(), b); b.append(']'); }
            b.append("],\"n\":").append(m.size()).append('}'); return;
        }
        if (v instanceof Set) { seq("set", c.getSimpleName(), (Set<?>) v, ((Set<?>) v).size(), b); return; }
        if (v instanceof Deque) { seq("deque", c.getSimpleName(), (Deque<?>) v, ((Deque<?>) v).size(), b); return; }
        if (v instanceof Collection) { seq("list", c.getSimpleName(), (Collection<?>) v, ((Collection<?>) v).size(), b); return; }
        if (v instanceof Map.Entry) { Map.Entry<?, ?> e = (Map.Entry<?, ?>) v; b.append("{\"t\":\"tuple\",\"c\":\"Entry\",\"v\":["); val(e.getKey(), b); b.append(','); val(e.getValue(), b); b.append("],\"n\":2}"); return; }
        String cn = c.getName();
        if (cn.startsWith("java.") || cn.startsWith("javax.") || cn.startsWith("jdk.") || cn.startsWith("sun.")) {
            String s; try { s = String.valueOf(v); } catch (Throwable e) { s = c.getSimpleName(); }
            b.append("{\"t\":\"other\",\"c\":"); str(c.getSimpleName(), b); b.append(",\"s\":"); str(s.length() > 80 ? s.substring(0, 80) + "…" : s, b); b.append('}'); return;
        }
        List<java.lang.reflect.Field> fs = fieldsOf(c);
        Set<String> names = new HashSet<>(); for (java.lang.reflect.Field f : fs) names.add(f.getName());
        java.lang.reflect.Field fv = null, fn = null, fl = null, fr = null;
        for (java.lang.reflect.Field f : fs) { String n = f.getName(); if (n.equals("val")) fv = f; else if (n.equals("next")) fn = f; else if (n.equals("left")) fl = f; else if (n.equals("right")) fr = f; }
        if (fv != null && fn != null && fl == null && Arrays.asList("val", "next", "prev", "random").containsAll(names)) {
            b.append("{\"t\":\"node\",\"v\":"); val(get(fv, v), b); b.append(",\"next\":"); val(get(fn, v), b); b.append('}'); return;
        }
        if (fv != null && fl != null && fr != null && Arrays.asList("val", "left", "right", "next", "parent").containsAll(names)) {
            b.append("{\"t\":\"tree\",\"v\":"); val(get(fv, v), b); b.append(",\"l\":"); val(get(fl, v), b); b.append(",\"r\":"); val(get(fr, v), b); b.append('}'); return;
        }
        b.append("{\"t\":\"obj\",\"c\":"); str(c.getSimpleName(), b); b.append(",\"v\":[");
        int k = 0;
        for (java.lang.reflect.Field f : fs) { if (k >= ITEMS) break; if (k++ > 0) b.append(','); b.append('['); str(f.getName(), b); b.append(','); val(get(f, v), b); b.append(']'); }
        b.append("]}");
    }

    // ---- steps
    static void snap(String ev, int ln, boolean hasRv, Object rv, String ex) {
        if (done) return;
        heap = new LinkedHashMap<>(); budget = OBJS;
        StringBuilder s = new StringBuilder();
        s.append("{\"ln\":").append(ln).append(",\"ev\":\"").append(ev).append("\",\"f\":[");
        int from = Math.max(0, stack.size() - SHOW);
        for (int i = from; i < stack.size(); i++) {
            F f = stack.get(i);
            if (i > from) s.append(',');
            s.append("{\"fn\":"); str(f.fn, s); s.append(",\"id\":").append(f.id).append(",\"ln\":").append(f.ln).append(",\"l\":[");
            int k = 0;
            if (f.names != null) for (int j = 0; j < f.names.length; j++) {
                Object x = f.vals[j];
                // a Solution with no fields of its own says nothing: leave "this" out, like Python's self
                if (f.names[j].equals("this") && (x == null || fieldsOf(x.getClass()).isEmpty())) continue;
                if (k++ > 0) s.append(',');
                s.append('['); str(f.names[j], s); s.append(','); val(x, s); s.append(']');
            }
            s.append("]}");
        }
        s.append("],\"o\":").append(out);
        if (from > 0) s.append(",\"hid\":").append(from);
        if (hasRv) { s.append(",\"rv\":"); val(rv, s); }
        if (ex != null) { s.append(",\"ex\":"); str(ex, s); }
        StringBuilder d = new StringBuilder();
        for (Map.Entry<Integer, String> e : heap.entrySet()) {
            if (e.getValue().equals(prev.get(e.getKey()))) continue;
            prev.put(e.getKey(), e.getValue());
            if (d.length() > 0) d.append(',');
            d.append('"').append(e.getKey()).append("\":").append(e.getValue());
        }
        if (d.length() > 0) s.append(",\"h\":{").append(d).append('}');
        s.append('}');
        parts.add(s.toString()); bytes += s.length();
        if (parts.size() >= MAX || bytes >= MAXB) { trunc = true; finish(); Runtime.getRuntime().halt(0); }
    }
    static F top() { return stack.isEmpty() ? null : stack.get(stack.size() - 1); }
    static void set(int ln, String[] names, Object[] vals) { F f = top(); f.ln = ln; f.names = names; f.vals = vals; }
    static void e(String fn, int ln, String[] names, Object[] vals) { F f = new F(); f.fn = fn; f.id = ++nf; stack.add(f); set(ln, names, vals); snap("call", ln, false, null, null); }
    static void s(int ln, String[] names, Object[] vals) { if (top() == null) return; set(ln, names, vals); snap("line", ln, false, null, null); }
    static void r0(int ln, String[] names, Object[] vals) { if (top() == null) return; set(ln, names, vals); snap("return", ln, true, null, null); }
    static <T> T r(int ln, String[] names, Object[] vals, T v) { if (top() != null) { set(ln, names, vals); snap("return", ln, true, v, null); } return v; }
    static int r(int ln, String[] names, Object[] vals, int v) { r(ln, names, vals, (Object) v); return v; }
    static long r(int ln, String[] names, Object[] vals, long v) { r(ln, names, vals, (Object) v); return v; }
    static double r(int ln, String[] names, Object[] vals, double v) { r(ln, names, vals, (Object) v); return v; }
    static float r(int ln, String[] names, Object[] vals, float v) { r(ln, names, vals, (Object) v); return v; }
    static boolean r(int ln, String[] names, Object[] vals, boolean v) { r(ln, names, vals, (Object) v); return v; }
    static char r(int ln, String[] names, Object[] vals, char v) { r(ln, names, vals, (Object) v); return v; }
    static short r(int ln, String[] names, Object[] vals, short v) { r(ln, names, vals, (Object) v); return v; }
    static byte r(int ln, String[] names, Object[] vals, byte v) { r(ln, names, vals, (Object) v); return v; }
    static void x(Throwable t) {
        F f = top();
        if (f == null || t == lastEx) return;
        lastEx = t;
        String m = t.getMessage();
        snap("exception", f.ln, false, null, t.getClass().getSimpleName() + (m != null ? ": " + m : ""));
    }
    static void p() { if (!stack.isEmpty()) stack.remove(stack.size() - 1); }
}
`;
}
