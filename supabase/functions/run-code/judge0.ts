// Sends one program to Judge0. The main server (JUDGE0_URL) always goes first; an optional
// Judge0-compatible backup (JUDGE0_FALLBACK_URL / JUDGE0_FALLBACK_KEY) takes over when it is down.
import { COMPILER_OPTIONS, dec, enc } from "./program.ts";

const JUDGE0_URL = (Deno.env.get("JUDGE0_URL") ?? "https://ce.judge0.com").replace(/\/+$/, "");
const JUDGE0_KEY = Deno.env.get("JUDGE0_KEY") ?? ""; // empty for the free public server
// Judge0 CE ids. Defaults: 71 = Python 3.8, 63 = Node 12, 62 = Java (OpenJDK 13), 54 = C++ (GCC 9.2),
// available everywhere. Newer Judge0 builds offer 92 = Python 3.11 and 93 = Node 18; set the env vars to use them.
export const LANGUAGE_IDS: Record<string, number> = {
  python: Number(Deno.env.get("JUDGE0_PYTHON_ID") ?? 71),
  javascript: Number(Deno.env.get("JUDGE0_JS_ID") ?? 63),
  java: Number(Deno.env.get("JUDGE0_JAVA_ID") ?? 62),
  cpp: Number(Deno.env.get("JUDGE0_CPP_ID") ?? 54),
};

export type Judge0Result = {
  stdout: string | null; stderr: string | null; compile_output: string | null;
  status: { id: number; description: string }; time: string | null; memory: number | null;
};

// Optional backup Judge0-compatible server (OnlineCompiler.io), used only when the main one is
// unreachable, times out or answers 5xx. Its free plan allows 4 runs at once and 60 a minute,
// rejects compiler_options, and reads the key from X-Auth-Token.
const JUDGE0_FALLBACK_URL = (Deno.env.get("JUDGE0_FALLBACK_URL") ?? "").replace(/\/+$/, "");
const JUDGE0_FALLBACK_KEY = Deno.env.get("JUDGE0_FALLBACK_KEY") ?? "";
const FALLBACK_SLOTS = 4;

// Every Judge0 server we tried was down or overloaded. Shown to the user as "try again soon".
export class RunnerDown extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// At most FALLBACK_SLOTS backup runs at once from this function instance (Submit runs every test in parallel).
let fallbackBusy = 0;
const fallbackQueue: (() => void)[] = [];
async function withFallbackSlot<T>(run: () => Promise<T>): Promise<T> {
  if (fallbackBusy >= FALLBACK_SLOTS) await new Promise<void>((r) => fallbackQueue.push(r));
  else fallbackBusy++;
  try {
    return await run();
  } finally {
    const next = fallbackQueue.shift();
    if (next) next(); else fallbackBusy--;
  }
}

// Self-hosted Judge0 and OnlineCompiler.io both read the key from X-Auth-Token.
const authHeaders = (key: string): Record<string, string> => (key ? { "X-Auth-Token": key } : {});

type Attempt = { ok: true; result: Judge0Result } | { ok: false; status: number; retryAfter: number; message: string };

async function post(url: string, key: string, body: Record<string, unknown>, timeoutMs: number): Promise<Attempt> {
  let res: Response;
  try {
    res = await fetch(`${url}/submissions?base64_encoded=true&wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(key) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    return { ok: false, status: 0, retryAfter: 0, message: (e as Error).message }; // connection error or timeout
  }
  if (res.ok) {
    const r = await res.json();
    return { ok: true, result: { ...r, stdout: dec(r.stdout), stderr: dec(r.stderr), compile_output: dec(r.compile_output) } };
  }
  const retryAfter = Number(res.headers.get("Retry-After")) || 0;
  await res.body?.cancel();
  return { ok: false, status: res.status, retryAfter, message: `Judge0 error ${res.status}` };
}

const down = (a: Attempt) => !a.ok && (a.status === 0 || a.status >= 500);

const compilerOptions = (language: string): Record<string, string> =>
  COMPILER_OPTIONS[language] ? { compiler_options: COMPILER_OPTIONS[language] } : {};

export async function judge(source: string, language: string, stdin: string, cpuSeconds = 3): Promise<Judge0Result> {
  const body: Record<string, unknown> = {
    source_code: enc(source), language_id: LANGUAGE_IDS[language], stdin: enc(stdin),
    cpu_time_limit: cpuSeconds, memory_limit: 256000,
  };

  // 1. The main server always goes first. Without a backup, a failure gets one retry.
  let a = await post(JUDGE0_URL, JUDGE0_KEY, { ...body, ...compilerOptions(language) }, 20_000);
  if (!JUDGE0_FALLBACK_URL && down(a)) {
    await sleep(1200);
    a = await post(JUDGE0_URL, JUDGE0_KEY, { ...body, ...compilerOptions(language) }, 20_000);
  }
  if (a.ok) return a.result;
  if (a.status === 429) throw new RunnerDown(a.message);
  if (!down(a)) throw new Error(a.message);
  if (!JUDGE0_FALLBACK_URL) {
    console.error(`run-code: Judge0 failed (${a.message})`);
    throw new RunnerDown(a.message);
  }

  // 2. Backup: no compiler_options (it answers 422). Its default C++ standard is already C++17 or newer.
  console.warn(`run-code: main Judge0 failed (${a.message}), using the backup`);
  const b = await withFallbackSlot(async () => {
    let r: Attempt = await post(JUDGE0_FALLBACK_URL, JUDGE0_FALLBACK_KEY, body, 35_000);
    for (let tries = 0; !r.ok && tries < 4 && (r.status === 429 || down(r)); tries++) {
      // 429: all slots busy or over the per-minute limit. Honor Retry-After, capped to fit the request.
      await sleep(r.status === 429 ? Math.min(r.retryAfter || 2, 10) * 1000 : 1500);
      r = await post(JUDGE0_FALLBACK_URL, JUDGE0_FALLBACK_KEY, body, 35_000);
    }
    return r;
  });
  if (b.ok) return b.result;
  console.error(`run-code: backup Judge0 failed too (${b.message})`);
  if (b.status === 429 || down(b)) throw new RunnerDown(b.message);
  throw new Error(b.message);
}
