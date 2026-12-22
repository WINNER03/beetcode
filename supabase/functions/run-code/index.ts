// Beetcode run-code edge function (behaves like LeetCode's Run / Submit)
//
// POST { problemId, language, code, mode: "run", tests?: string[] }
//   Runs the user's code on the given test inputs (the editable "Testcase" tab; defaults to the
//   examples). Expected output is computed by the hidden reference solution, so custom cases work.
//   Nothing is saved.
// POST { problemId, language, code, mode: "submit" }
//   Runs every test (including hidden ones), stops reporting at the first failure like LeetCode,
//   saves the submission and progress.
// POST { problemId, language, code, mode: "trace", test: string }
//   Visual debugger: runs one test with a step recorder (tracer.ts for Python; jstracer.ts for
//   JavaScript, which instruments the code with acorn; typedtracer.ts for Java and C++, which
//   instruments it with tree-sitter) and returns every step
//   (line, call stack, variables, data structures). Nothing is saved.
//
// Program sent to Judge0:
//   RUNTIME prelude + problem prelude + USER CODE + RUNTIME helpers + problem harness
// Each test's input is a JSON array of arguments on stdin. The harness prints the user's own debug
// output first, then a marker line, then the judged JSON result.
import { createClient } from "npm:@supabase/supabase-js@2";
import { RUNTIME } from "./runtime.ts";
import { assemble, COMPILER_OPTIONS, dec, enc, fixLineNumbers, type Runtime } from "./program.ts";
import { check, splitOutput } from "./compare.ts";
import { pythonTracer, TRACE_MARKER } from "./tracer.ts";
import { instrumentJs, jsTracerRuntime } from "./jstracer.ts";
import { cppTracerRuntime, expandCppMacros, instrumentCpp, instrumentJava, javaTracerRuntime } from "./typedtracer.ts";
import { parserFor } from "./treesitter.ts";
import * as acorn from "npm:acorn@8";

// Java and C++ code with step hooks spliced in (typedtracer.ts), or null when it cannot be parsed
async function instrumentTyped(language: "java" | "cpp", code: string): Promise<string | null> {
  try {
    const parser = await parserFor(language);
    const src = language === "cpp" ? expandCppMacros(code) : code;
    const tree = parser.parse(src);
    const out = tree ? (language === "cpp" ? instrumentCpp(tree.rootNode, src) : instrumentJava(tree.rootNode, src)) : null;
    tree?.delete();
    parser.delete();
    return out;
  } catch (e) {
    console.error("visualizer: tree-sitter failed", e);
    return null;
  }
}

// Drop an echoed instrumented source line (and the ^ marker under it) from a Node error
const hideRecorder = (text: string | null) => {
  if (!text) return text;
  const out: string[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes("__vz")) { out.push(lines[i]); continue; }
    if (/^\s*\^+\s*$/.test(lines[i + 1] ?? "")) i++;
  }
  return out.join("\n");
};

const JUDGE0_URL = Deno.env.get("JUDGE0_URL") ?? "https://judge0-ce.p.rapidapi.com";
const JUDGE0_KEY = Deno.env.get("JUDGE0_KEY") ?? ""; // RapidAPI key, empty if self-hosted
const SUBMITS_PER_MINUTE = 5;
const MAX_CUSTOM_TESTS = 8;
const MAX_TEST_CHARS = 20_000;

// Judge0 CE ids. Defaults: 71 = Python 3.8, 63 = Node 12, 62 = Java (OpenJDK 13), 54 = C++ (GCC 9.2),
// available everywhere. Newer Judge0 builds offer 92 = Python 3.11 and 93 = Node 18; set the env vars to use them.
const LANGUAGE_IDS: Record<string, number> = {
  python: Number(Deno.env.get("JUDGE0_PYTHON_ID") ?? 71),
  javascript: Number(Deno.env.get("JUDGE0_JS_ID") ?? 63),
  java: Number(Deno.env.get("JUDGE0_JAVA_ID") ?? 62),
  cpp: Number(Deno.env.get("JUDGE0_CPP_ID") ?? 54),
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Judge0Result = {
  stdout: string | null; stderr: string | null; compile_output: string | null;
  status: { id: number; description: string }; time: string | null; memory: number | null;
};

// Optional second Judge0 server, used when the main one is down (for example a RapidAPI key
// next to the free public server).
const JUDGE0_FALLBACK_URL = Deno.env.get("JUDGE0_FALLBACK_URL") ?? "";
const JUDGE0_FALLBACK_KEY = Deno.env.get("JUDGE0_FALLBACK_KEY") ?? "";
const ENDPOINTS = [{ url: JUDGE0_URL, key: JUDGE0_KEY }]
  .concat(JUDGE0_FALLBACK_URL ? [{ url: JUDGE0_FALLBACK_URL, key: JUDGE0_FALLBACK_KEY }] : []);

// Every Judge0 server we tried was down or overloaded. Shown to the user as "try again soon".
class RunnerDown extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Server outages and rate limits are worth retrying; anything else is a real error.
const transient = (status: number) => status === 429 || status >= 500;

async function judge(source: string, language: string, stdin: string, cpuSeconds = 3): Promise<Judge0Result> {
  const body: Record<string, unknown> = {
    source_code: enc(source), language_id: LANGUAGE_IDS[language], stdin: enc(stdin),
    cpu_time_limit: cpuSeconds, memory_limit: 256000,
  };
  if (COMPILER_OPTIONS[language]) body.compiler_options = COMPILER_OPTIONS[language];
  let last = "";
  for (const { url, key } of ENDPOINTS) {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (key) {
      headers["X-RapidAPI-Key"] = key;
      headers["X-RapidAPI-Host"] = new URL(url).host;
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await sleep(1200);
      let res: Response;
      try {
        res = await fetch(`${url}/submissions?base64_encoded=true&wait=true`, {
          method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000),
        });
      } catch (e) {
        last = (e as Error).message;
        continue;
      }
      if (res.ok) {
        const r = await res.json();
        return { ...r, stdout: dec(r.stdout), stderr: dec(r.stderr), compile_output: dec(r.compile_output) };
      }
      last = `Judge0 error ${res.status}`;
      await res.body?.cancel();
      if (!transient(res.status)) throw new Error(last);
    }
  }
  console.error(`run-code: every Judge0 server failed (${last})`);
  throw new RunnerDown(last);
}

const STATUS_KEY = (id: number, ranOk: boolean, passed: boolean) =>
  passed ? "accepted" : ranOk ? "wrong_answer" : id === 6 ? "compile_error" : id === 5 ? "time_limit" : "runtime_error";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  // Identify the caller from their JWT
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: "Please sign in to run code." }, 401);

  const body = await req.json();
  const { problemId, language, code, mode } = body;
  if (!LANGUAGE_IDS[language] || !RUNTIME[language]) return json({ error: "Unsupported language" }, 400);
  if (typeof code !== "string" || code.length > 50_000) return json({ error: "Invalid code" }, 400);
  if (mode !== "run" && mode !== "submit" && mode !== "trace") return json({ error: "Invalid mode" }, 400);

  // Service role: can read hidden tests, harnesses and reference solutions
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (mode === "submit") {
    const since = new Date(Date.now() - 60_000).toISOString();
    const { count } = await admin.from("submissions").select("id", { count: "exact", head: true })
      .eq("user_id", user.id).gte("created_at", since);
    if ((count ?? 0) >= SUBMITS_PER_MINUTE) return json({ error: "Too many submissions. Wait a minute and try again." }, 429);
  }

  const [{ data: problem }, { data: runtimes }] = await Promise.all([
    admin.from("problems").select("compare_mode, params").eq("id", problemId).single(),
    admin.from("problem_runtime").select("language, prelude, harness, reference").eq("problem_id", problemId),
  ]);
  const rt = runtimes?.find((r) => r.language === language) as Runtime | undefined;
  const pyRt = runtimes?.find((r) => r.language === "python") as Runtime | undefined;
  if (!problem || !rt || !pyRt) return json({ error: "Problem not found" }, 404);

  const user_ = assemble(language, rt, code);
  const userLines = code.split("\n").length;

  const grade = (r: Judge0Result, input: string, expected: string) => {
    const [stdout, result] = splitOutput(r.stdout);
    const ranOk = (r.status.id === 3 || r.status.id === 4) && result !== ""; // finished; we judge output ourselves
    const passed = ranOk && check(problem.compare_mode, input, expected, result);
    return {
      passed,
      status: STATUS_KEY(r.status.id, ranOk, passed),
      input, expected,
      output: result,
      stdout,
      // Compiler warnings from a successful build are not shown
      stderr: fixLineNumbers(r.status.id === 6 ? r.compile_output : r.stderr, user_.offset, userLines, language),
      timeMs: r.time ? Math.round(parseFloat(r.time) * 1000) : null,
      memoryKb: r.memory,
    };
  };
  const runOne = async (input: string, expected: string) => grade(await judge(user_.source, language, input), input, expected);

  // Same shape check as Run: a JSON array with one value per parameter
  const badInput = (inp: string, i: number) => {
    if (inp.length > MAX_TEST_CHARS) return `Case ${i + 1} is too large.`;
    let parsed: unknown;
    try { parsed = JSON.parse(inp); } catch { return `Case ${i + 1}: every value must be valid JSON.`; }
    const nParams = (problem.params as string[]).length;
    if (!Array.isArray(parsed) || parsed.length !== nParams) return `Case ${i + 1}: expected ${nParams} value(s).`;
    return null;
  };

  try {
    // ---------------------------------------------------------------- TRACE
    if (mode === "trace") {
      const input = String(body.test ?? "");
      const bad = badInput(input, 0);
      if (bad) return json({ error: bad }, 400);
      let traced = user_; // code we cannot instrument runs as is, so the user sees their own errors
      let instrumented = true;
      if (language === "python") traced = assemble(language, rt, code, pythonTracer(user_.offset + 1, user_.offset + userLines));
      else if (language === "javascript") {
        const inst = instrumentJs(code, acorn.parse as never);
        if ("code" in inst) traced = assemble(language, rt, inst.code, jsTracerRuntime());
        else instrumented = false;
      } else {
        const out = await instrumentTyped(language as "java" | "cpp", code);
        if (out === null) instrumented = false;
        else traced = language === "cpp" ? assemble(language, rt, out, "", cppTracerRuntime()) : assemble(language, rt, out, javaTracerRuntime());
      }
      let r = await judge(traced.source, language, input, 5);
      // Java and C++: when the instrumented program does not build, build the user's own code to show
      // their real compiler errors. If that builds, it is the instrumenting that failed: say so.
      if ((language === "java" || language === "cpp") && (r.status.id === 6 || !instrumented)) {
        const plain = instrumented ? await judge(user_.source, language, input, 5) : r;
        if (plain.status.id !== 6) return json({ error: "The visualizer could not follow this code. Use Run to see its output." }, 422);
        r = plain;
        traced = user_;
      }
      const raw = r.stdout ?? "";
      const at = raw.indexOf(TRACE_MARKER);
      let trace: { truncated: boolean; steps: unknown[] } = { truncated: false, steps: [] };
      if (at >= 0) {
        try { trace = JSON.parse(raw.slice(at + TRACE_MARKER.length)); } catch { /* cut off: show what ran */ }
      }
      const [stdout, result] = splitOutput(at >= 0 ? raw.slice(0, at) : raw);
      const finished = (r.status.id === 3 || r.status.id === 4) && result !== "";
      return json({
        mode, input,
        status: trace.truncated ? "truncated" : finished ? "finished" : STATUS_KEY(r.status.id, false, false),
        truncated: trace.truncated, steps: trace.steps,
        output: result, stdout,
        // Node echoes the throwing source line, which is instrumented: hide the recorder's code
        stderr: hideRecorder(fixLineNumbers(r.status.id === 6 ? r.compile_output : r.stderr, traced.offset, userLines, language)),
      });
    }

    // ------------------------------------------------------------------ RUN
    if (mode === "run") {
      let inputs: string[];
      if (Array.isArray(body.tests) && body.tests.length) {
        inputs = body.tests.slice(0, MAX_CUSTOM_TESTS).map(String);
      } else {
        const { data } = await admin.from("test_cases").select("input").eq("problem_id", problemId)
          .eq("is_hidden", false).order("order_index");
        inputs = (data ?? []).map((t) => t.input);
      }

      for (const [i, inp] of inputs.entries()) {
        const bad = badInput(inp, i);
        if (bad) return json({ error: bad }, 400);
      }

      // Expected output comes from the hidden reference solution (Python), run alongside the user's code
      const ref = assemble("python", pyRt, pyRt.reference);
      const cases = await Promise.all(inputs.map(async (inp) => {
        const [e, u] = await Promise.all([judge(ref.source, "python", inp), judge(user_.source, language, inp)]);
        const expected = splitOutput(e.stdout)[1];
        if (!(e.status.id === 3 || e.status.id === 4) || !expected) {
          return { passed: false, status: "invalid_testcase", input: inp, expected: "", output: "", stdout: "",
            stderr: "This test case isn't valid for this problem. Check the constraints.", timeMs: null, memoryKb: null };
        }
        return grade(u, inp, expected);
      }));
      const firstBad = cases.find((c) => !c.passed);
      return json({ mode, status: firstBad ? firstBad.status : "accepted", cases });
    }

    // --------------------------------------------------------------- SUBMIT
    const { data: tests, error } = await admin.from("test_cases").select("input, expected_output")
      .eq("problem_id", problemId).order("order_index");
    if (error || !tests?.length) return json({ error: "No tests found" }, 404);

    const results = await Promise.all(tests.map((t) => runOne(t.input, t.expected_output)));
    const passedCount = results.filter((r) => r.passed).length;
    const firstFail = results.find((r) => !r.passed) ?? null;
    const status = firstFail ? firstFail.status : "accepted";
    const runtimeMs = Math.max(0, ...results.map((r) => r.timeMs ?? 0));
    const memoryKb = Math.max(0, ...results.map((r) => r.memoryKb ?? 0)) || null;

    const { data: saved } = await admin.from("submissions").insert({
      user_id: user.id, problem_id: problemId, language, code,
      status, passed: passedCount, total: results.length, runtime_ms: runtimeMs, memory_kb: memoryKb,
    }).select("id, created_at").single();

    const { data: existing } = await admin.from("user_progress").select("status")
      .eq("user_id", user.id).eq("problem_id", problemId).maybeSingle();
    const solved = !firstFail || existing?.status === "solved";
    await admin.from("user_progress").upsert({
      user_id: user.id, problem_id: problemId, last_language: language,
      last_opened_at: new Date().toISOString(),
      status: solved ? "solved" : "attempted",
      ...(!firstFail && existing?.status !== "solved" ? { solved_at: new Date().toISOString() } : {}),
    });

    // Like LeetCode: on failure show only the first failing case ("last executed input")
    return json({
      mode, status, passed: passedCount, total: results.length, runtimeMs, memoryKb,
      failedCase: firstFail, submission: saved,
    });
  } catch (e) {
    if (e instanceof RunnerDown) {
      return json({ error: "The code runner is temporarily down. Please try again in a minute.", code: "runner_down" }, 503);
    }
    return json({ error: `Code runner unavailable: ${(e as Error).message}` }, 502);
  }
});
