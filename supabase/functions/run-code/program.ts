// Builds the program sent to Judge0 and cleans up what comes back. Shared by index.ts and the tests.
import { RUNTIME } from "./runtime.ts";

export const COMPILER_OPTIONS: Record<string, string> = { cpp: "-std=c++17 -O2" };
// The file name Judge0 gives each program, as it appears in error messages, and what we show instead
export const SOURCE_FILE: Record<string, RegExp> = {
  javascript: /\/?[\w/.-]*script\.js:(\d+)(:\d+)?/g,
  java: /Main\.java:(\d+)()/g,
  cpp: /main\.cpp:(\d+)(:\d+)?/g,
};
export const USER_FILE: Record<string, string> = { javascript: "solution.js", java: "Solution.java", cpp: "solution.cpp" };

export type Runtime = { prelude: string; harness: string; reference: string };

// base64 both ways, so compiler messages that are not valid UTF-8 (GCC's quotes) cannot break the request
export const enc = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
export const dec = (s: string | null) =>
  s == null ? null : new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

// Java: Judge0 compiles Main.java, so user imports move onto the prelude's import line (line numbers
// stay put) and a top-level `public class` becomes package-private. Mirrors java_prepare() in scripts/beet_langs.py.
const JAVA_IMPORT = /^[ \t]*import[ \t]+(?:static[ \t]+)?[\w.]+(?:\.\*)?[ \t]*;[ \t]*$/gm;
export function prepareJava(code: string): [string, string] {
  const imports = (code.match(JAVA_IMPORT) ?? []).map((l) => l.trim());
  const body = code.replace(JAVA_IMPORT, "").replace(/^public[ \t]+((?:final[ \t]+|abstract[ \t]+)*class[ \t])/gm, "$1");
  return [imports.join(" "), body];
}

// beforeHarness: extra code placed after the helpers, right before the harness runs (the visual debugger's tracer).
// beforeCode: extra code placed right before the user's code (the C++ tracer, which that code calls).
export function assemble(language: string, rt: Runtime, code: string, beforeHarness = "", beforeCode = "") {
  const base = RUNTIME[language];
  let prelude = base.prelude;
  if (language === "java") {
    const [imports, body] = prepareJava(code);
    if (imports) prelude = prelude.replace(/\n$/, " " + imports + "\n");
    code = body;
  }
  const head = prelude + (rt.prelude ? rt.prelude + "\n" : "") + (beforeCode ? beforeCode + "\n" : "");
  return { source: head + code + "\n" + base.helpers + beforeHarness + rt.harness, offset: head.split("\n").length - 1 };
}

// Error messages should point at the user's own line numbers, not the assembled file's.
export function fixLineNumbers(text: string | null, offset: number, userLines: number, language: string): string | null {
  if (!text) return text;
  const map = (n: number, fmt: (k: number) => string, orig: string) => {
    const k = n - offset;
    if (k < 1) return orig;
    return k <= userLines ? fmt(k) : "(judge harness)";
  };
  let out = text;
  if (language === "python") out = out.replace(/line (\d+)/g, (m, n) => map(Number(n), (k) => `line ${k}`, m));
  const file = SOURCE_FILE[language];
  if (file) out = out.replace(file, (m, n, col) => map(Number(n), (k) => `${USER_FILE[language]}:${k}${col ?? ""}`, m));
  if (language === "cpp") {
    // GCC also quotes the source line ("    8 |   int x = ...") and names the file without a line
    out = out
      .replace(/^( *)(\d+) \|/gm, (m, pad, n) => map(Number(n), (k) => `${pad}${String(k).padStart(String(n).length)} |`, m))
      .replace(/main\.cpp:/g, `${USER_FILE.cpp}:`);
  }
  return out;
}
