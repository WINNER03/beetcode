// Local code checks for the in-editor mentor. They run in the browser on every pause, with no AI call:
// unbalanced brackets, Python's missing colons, assignment used as a comparison, and the slips people
// make when they switch languages (len() in JavaScript, .push in Python, True vs true…).
// Pure functions with type-only imports, so Node can unit-test them directly.
import type { Annotation } from "./types";

type Lang = "python" | "javascript" | "java" | "cpp" | string;

// Replace the contents of strings and comments with spaces, keeping every other character in place,
// so the checks below never fire on text inside a string or a comment and column numbers stay right.
export function mask(code: string, language: Lang): string {
  const py = language === "python";
  const out = code.split("");
  let i = 0;
  const blank = (from: number, to: number) => {
    for (let k = from; k < to && k < out.length; k++) if (out[k] !== "\n") out[k] = " ";
  };
  while (i < code.length) {
    const c = code[i];
    const two = code.slice(i, i + 2);
    const three = code.slice(i, i + 3);
    if (py && c === "#") {
      const end = code.indexOf("\n", i);
      blank(i, end < 0 ? code.length : end);
      i = end < 0 ? code.length : end;
    } else if (!py && two === "//") {
      const end = code.indexOf("\n", i);
      blank(i, end < 0 ? code.length : end);
      i = end < 0 ? code.length : end;
    } else if (!py && two === "/*") {
      const end = code.indexOf("*/", i + 2);
      const stop = end < 0 ? code.length : end + 2;
      blank(i, stop);
      i = stop;
    } else if (py && (three === '"""' || three === "'''")) {
      const end = code.indexOf(three, i + 3);
      const stop = end < 0 ? code.length : end + 3;
      blank(i + 3, stop - 3);
      i = stop;
    } else if (c === '"' || c === "'" || (c === "`" && language === "javascript")) {
      let j = i + 1;
      while (j < code.length && code[j] !== c) {
        if (code[j] === "\\") j++;
        else if (code[j] === "\n" && c !== "`") break; // unterminated: stop at the line end
        j++;
      }
      blank(i + 1, j);
      i = j + 1;
    } else {
      i++;
    }
  }
  return out.join("");
}

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

function lineOf(code: string, index: number) {
  let n = 1;
  for (let k = 0; k < index; k++) if (code[k] === "\n") n++;
  return n;
}

// Bracket problems: a closer with no opener, a closer of the wrong kind, or an opener never closed
export function bracketIssues(masked: string): Annotation[] {
  const stack: { ch: string; at: number }[] = [];
  const issues: Annotation[] = [];
  for (let i = 0; i < masked.length; i++) {
    const c = masked[i];
    if (c === "(" || c === "[" || c === "{") stack.push({ ch: c, at: i });
    else if (c in PAIRS) {
      const top = stack[stack.length - 1];
      if (!top) {
        issues.push({ line: lineOf(masked, i), severity: "error", source: "local", message: `This '${c}' has no matching '${PAIRS[c]}' before it.` });
      } else if (top.ch !== PAIRS[c]) {
        issues.push({ line: lineOf(masked, i), severity: "error", source: "local", message: `Expected a closing bracket for the '${top.ch}' on line ${lineOf(masked, top.at)}, but found '${c}'.` });
        stack.pop();
      } else {
        stack.pop();
      }
    }
  }
  for (const open of stack.slice(0, 3)) {
    issues.push({ line: lineOf(masked, open.at), severity: "error", source: "local", message: `This '${open.ch}' is never closed.` });
  }
  return issues;
}

// True while the code is clearly mid-statement (open brackets, a line ending in an operator):
// the mentor waits longer before commenting, so it does not interrupt the learner.
export function looksUnfinished(code: string, language: Lang): boolean {
  const masked = mask(code, language);
  let depth = 0;
  for (const c of masked) {
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c in PAIRS) depth--;
  }
  // Java / C++ / JS functions are wrapped in braces, so depth > 0 is normal there only inside the class
  // and function bodies the starter gives; a round or square bracket left open is the real signal.
  const roundOpen = (masked.match(/[([]/g) ?? []).length > (masked.match(/[)\]]/g) ?? []).length;
  const last = masked.split("\n").map((l) => l.trimEnd()).filter(Boolean).pop() ?? "";
  const dangling = /([=+\-*/%<>&|,.]|\band|\bor|\bnot)$/.test(last) && !/(\+\+|--)$/.test(last);
  return roundOpen || dangling || (language === "python" && depth > 0);
}

type Rule = { re: RegExp; message: string; replace?: string; severity?: "error" | "warning"; langs: Lang[] };

const C_LIKE = ["javascript", "java", "cpp"];
const RULES: Rule[] = [
  { re: /\.(lenght|legnth|lengh|lentgh)\b/g, message: "Misspelled: it is `length`.", replace: ".length", langs: ["javascript", "java", "cpp", "python"] },
  { re: /\blen\(/g, message: "`len()` is Python. In JavaScript use `.length` on the array or string.", langs: ["javascript"] },
  { re: /\.append\(/g, message: "JavaScript arrays have no `append`: use `.push(...)`.", replace: ".push(", langs: ["javascript"] },
  { re: /\b(True|False|None)\b/g, message: "JavaScript writes these in lowercase: `true`, `false`, `null`.", langs: ["javascript"] },
  { re: /\belif\b/g, message: "`elif` is Python. Write `else if`.", replace: "else if", langs: C_LIKE },
  { re: /\.push\(/g, message: "Python lists have no `push`: use `.append(...)`.", replace: ".append(", langs: ["python"] },
  { re: /\.length\b/g, message: "Python has no `.length`: use `len(...)`.", langs: ["python"] },
  { re: /\b(true|false|null|undefined)\b/g, message: "Python writes these as `True`, `False` and `None`.", langs: ["python"] },
  { re: /&&|\|\|/g, message: "Python uses the words `and` / `or` instead of `&&` / `||`.", langs: ["python"] },
  { re: /\belse\s+if\b/g, message: "Python writes `elif`, not `else if`.", replace: "elif", langs: ["python"] },
  { re: /\b(\w+)\+\+|\+\+(\w+)\b/g, message: "Python has no `++`: write `+= 1`.", langs: ["python"] },
  { re: /\b(var|let|const)\s+[A-Za-z_]/g, message: "Python needs no declaration keyword: just assign, like `seen = {}`.", langs: ["python"] },
  { re: /\.size\(\)/g, message: "In JavaScript use `.length` for arrays or `.size` (no parentheses) for a Map or Set.", langs: ["javascript"] },
];

const PY_BLOCK = /^\s*(if|elif|else|for|while|def|class|try|except|finally|with)\b/;

export function localDiagnostics(code: string, language: Lang): Annotation[] {
  if (!code.trim()) return [];
  const masked = mask(code, language);
  const issues = bracketIssues(masked);
  const lines = code.split("\n");
  const mlines = masked.split("\n");

  mlines.forEach((m, idx) => {
    const line = idx + 1;
    const original = lines[idx];
    const body = m.trimEnd();
    if (!body.trim()) return;

    // Python: block statements end with a colon (only when the statement fits on this line)
    if (language === "python" && PY_BLOCK.test(body) && !body.endsWith(":") && !body.endsWith("\\")) {
      const opens = (body.match(/[([{]/g) ?? []).length;
      const closes = (body.match(/[)\]}]/g) ?? []).length;
      if (opens === closes && !/\blambda\b/.test(body)) {
        issues.push({
          line, severity: "error", source: "local",
          message: "Python needs a `:` at the end of this line to start the block.",
          fix: { line, endLine: line, code: original.replace(/\s*$/, ":") },
        });
      }
    }

    // Assignment where a comparison was meant
    if (language === "python" && /^\s*(if|elif|while)\s+[A-Za-z_][\w.[\]]*\s*=[^=]/.test(body)) {
      issues.push({ line, severity: "error", source: "local", message: "`=` assigns a value. To compare, use `==`." });
    }
    if (language !== "python" && /\b(if|while)\s*\(\s*[A-Za-z_][\w.[\]]*\s*=[^=]/.test(body)) {
      issues.push({
        line, severity: "warning", source: "local",
        message: `This assigns instead of comparing. Use ${language === "javascript" ? "`===`" : "`==`"} to compare.`,
      });
    }

    for (const rule of RULES) {
      if (!rule.langs.includes(language)) continue;
      rule.re.lastIndex = 0;
      const hit = rule.re.exec(m);
      if (!hit) continue;
      let fix: Annotation["fix"];
      if (rule.replace) {
        // Replace at the masked position, so a match inside a string is never touched
        const fixed = original.slice(0, hit.index) + hit[0].replace(new RegExp(rule.re.source), rule.replace) + original.slice(hit.index + hit[0].length);
        fix = { line, endLine: line, code: fixed };
      }
      issues.push({ line, severity: rule.severity ?? "error", source: "local", message: rule.message, ...(fix ? { fix } : {}) });
    }
  });

  // One issue per line is enough to read; errors before warnings
  const seen = new Set<number>();
  return issues
    .sort((a, b) => a.line - b.line || (a.severity === "error" ? -1 : 1))
    .filter((a) => (seen.has(a.line) ? false : (seen.add(a.line), true)));
}

// Whitespace-insensitive form of the code: a change here is worth the mentor's attention
export function normalizeCode(code: string): string {
  return code.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()).join("\n");
}

// A short "what changed since last time" summary for the mentor: added (+) and removed (-) lines
export function lineDiff(before: string, after: string, max = 30): string {
  const a = before.split("\n");
  const b = after.split("\n");
  // Trim the common start and end, then diff only the middle (code here is small)
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) { endA--; endB--; }
  const midA = a.slice(start, endA + 1);
  const midB = b.slice(start, endB + 1);
  if (midA.length * midB.length > 40000) {
    return [...midA.map((l) => `- ${l}`), ...midB.map((l, i) => `+ ${start + i + 1}: ${l}`)].slice(0, max).join("\n");
  }
  // Longest common subsequence on the middle lines
  const dp: number[][] = Array.from({ length: midA.length + 1 }, () => new Array(midB.length + 1).fill(0));
  for (let i = midA.length - 1; i >= 0; i--) {
    for (let j = midB.length - 1; j >= 0; j--) {
      dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < midA.length || j < midB.length) {
    if (i < midA.length && j < midB.length && midA[i] === midB[j]) { i++; j++; }
    else if (j < midB.length && (i >= midA.length || dp[i][j + 1] >= dp[i + 1][j])) { if (midB[j].trim()) out.push(`+ ${start + j + 1}: ${midB[j]}`); j++; }
    else { if (midA[i].trim()) out.push(`- ${midA[i]}`); i++; }
  }
  return out.slice(0, max).join("\n");
}

// An AI annotation remembers the text of its line, so it can follow the line when code above moves,
// and disappear once the learner edits that line (it would be about outdated code).
export type Anchored = Annotation & { anchor: string };

// Follow each annotation's line to where it is now (within a few lines), or drop it if the line changed
export function reanchor(list: Anchored[], code: string): Anchored[] {
  const lines = code.split("\n");
  const out: Anchored[] = [];
  for (const a of list) {
    let found = -1;
    for (let d = 0; d <= 12 && found < 0; d++) {
      for (const k of [a.line - 1 + d, a.line - 1 - d]) {
        if (k >= 0 && k < lines.length && lines[k] === a.anchor) { found = k; break; }
      }
    }
    if (found < 0) continue;
    const shift = found + 1 - a.line;
    out.push(shift ? { ...a, line: a.line + shift, ...(a.fix ? { fix: { ...a.fix, line: a.fix.line + shift, endLine: a.fix.endLine + shift } } : {}) } : a);
  }
  return out;
}
