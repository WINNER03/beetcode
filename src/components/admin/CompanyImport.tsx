"use client";

// Admin: paste a company's latest question list, preview what matches Beetcode problems, save it.
// Saving writes company_lists (row-level security lets only admins write); the company page reads it.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { parseCompanyList } from "@/lib/study/importList";
import { companySlug } from "@/lib/study/companies";

export type SavedList = { slugs: string[]; updatedAt: string | null; source: "saved" | "built-in" };

const PERIODS = [
  { id: "30d", label: "Last 30 days" },
  { id: "3m", label: "Last 3 months" },
  { id: "6m", label: "Last 6 months" },
  { id: "all", label: "All time" },
] as const;

const fmt = (iso: string | null) => (iso ? new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "never");

export default function CompanyImport({ companies, problems, current, initialCompany }: {
  companies: string[]; problems: { slug: string; title: string }[];
  current: Record<string, Record<string, SavedList>>; initialCompany: string;
}) {
  const router = useRouter();
  const [company, setCompany] = useState(initialCompany);
  const [period, setPeriod] = useState<string>("30d");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const preview = useMemo(() => parseCompanyList(text, problems), [text, problems]);
  const found = preview.items.filter((i) => i.onBeetcode);
  const missing = preview.items.filter((i) => !i.onBeetcode);
  const now = current[company]?.[period];
  const titleOf = useMemo(() => new Map(problems.map((p) => [p.slug, p.title])), [problems]);

  async function save() {
    if (!preview.items.length) return;
    setBusy(true);
    setMsg(null);
    const { error } = await createClient().from("company_lists")
      .upsert({ company, period, slugs: preview.items.map((i) => i.slug) }, { onConflict: "company,period" });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: `Could not save: ${error.message}` });
    setText("");
    setMsg({ ok: true, text: `Saved ${preview.items.length} problems for ${company}, ${PERIODS.find((p) => p.id === period)?.label.toLowerCase()}.` });
    router.refresh();
  }

  async function reset() {
    if (!confirm(`Remove the saved ${company} list for this period and go back to the built-in one?`)) return;
    setBusy(true);
    const { error } = await createClient().from("company_lists").delete().eq("company", company).eq("period", period);
    setBusy(false);
    setMsg(error ? { ok: false, text: `Could not reset: ${error.message}` } : { ok: true, text: "Back to the built-in list." });
    router.refresh();
  }

  async function copyMissing() {
    await navigator.clipboard.writeText(missing.map((m) => (m.n ? `${m.n}. ${m.title}` : m.title)).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <select value={company} onChange={(e) => { setCompany(e.target.value); setMsg(null); }} aria-label="Company"
          className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">
          {companies.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="flex flex-wrap gap-1 rounded-lg border border-zinc-800 p-1" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.id} role="tab" aria-selected={period === p.id} onClick={() => { setPeriod(p.id); setMsg(null); }}
              className={`rounded-md px-3 py-1.5 text-sm ${period === p.id ? "bg-rose-600 text-white" : "text-zinc-400 hover:text-zinc-100"}`}>
              {p.label} <span className="opacity-70">({current[company]?.[p.id]?.slugs.length ?? 0})</span>
            </button>
          ))}
        </div>
        <Link href={`/companies/${companySlug(company)}`} className="ml-auto text-sm text-rose-400 hover:underline">View page ↗</Link>
      </div>

      {now && (
        <p className="text-sm text-zinc-400">
          Now showing <span className="text-zinc-200">{now.slugs.length} problems</span>
          {now.source === "saved" ? <> saved here, updated {fmt(now.updatedAt)}.</> : <> from the built-in list{now.updatedAt ? ` (${fmt(now.updatedAt)})` : ""}.</>}
          {now.source === "saved" && (
            <button onClick={reset} disabled={busy} className="ml-2 text-zinc-500 underline hover:text-zinc-200">Reset to built-in</button>
          )}
        </p>
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-200">Paste the list</span>
        <textarea
          value={text} onChange={(e) => { setText(e.target.value); setMsg(null); }} rows={10} spellCheck={false}
          placeholder={"1. Two Sum\n58.3%\nEasy\n\n20. Valid Parentheses\n45.6%\nEasy\n\n(also works: one problem link or slug per line)"}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 outline-none focus:border-rose-500"
        />
      </label>

      {preview.items.length > 0 && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="font-medium">{preview.items.length} problems</span>
            <span className="text-emerald-400">✓ {found.length} on Beetcode (shown on the page)</span>
            {missing.length > 0 && <span className="text-amber-300">● {missing.length} not on Beetcode yet (hidden until added)</span>}
            {preview.duplicates > 0 && <span className="text-zinc-500">{preview.duplicates} duplicate{preview.duplicates === 1 ? "" : "s"} ignored</span>}
            <button onClick={save} disabled={busy}
              className="ml-auto rounded-md bg-rose-600 px-4 py-1.5 font-medium text-white hover:bg-rose-500 disabled:opacity-50">
              {busy ? "Saving…" : `Save as ${company} · ${PERIODS.find((p) => p.id === period)?.label}`}
            </button>
          </div>
          <ol className="mt-3 max-h-96 divide-y divide-zinc-800 overflow-y-auto text-sm">
            {preview.items.map((i, k) => (
              <li key={i.slug} className="flex items-center gap-3 py-1.5">
                <span className="w-7 shrink-0 text-right text-zinc-600">{k + 1}</span>
                <span className={`shrink-0 ${i.onBeetcode ? "text-emerald-400" : "text-amber-300"}`}>{i.onBeetcode ? "✓" : "●"}</span>
                {i.onBeetcode
                  ? <Link href={`/problems/${i.slug}`} className="min-w-0 truncate hover:text-rose-400">{titleOf.get(i.slug) ?? i.title}</Link>
                  : <span className="min-w-0 truncate text-zinc-400">{i.n ? `${i.n}. ` : ""}{i.title}</span>}
                <span className="ml-auto shrink-0 font-mono text-xs text-zinc-600">{i.slug}</span>
              </li>
            ))}
          </ol>
          {missing.length > 0 && (
            <p className="mt-3 border-t border-zinc-800 pt-3 text-sm text-zinc-400">
              Problems to add to Beetcode: {missing.length}.{" "}
              <button onClick={copyMissing} className="text-rose-400 hover:underline">{copied ? "Copied!" : "Copy their titles"}</button>
            </p>
          )}
        </section>
      )}

      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}
