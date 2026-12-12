"use client";

// Study list page: shows progress toward the list's certificate, lets the user claim it once
// every problem is solved, and links to it afterwards.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

type Props = { list: string; total: number; complete: boolean; certId: string | null; defaultName: string };

export default function ClaimCertificate({ list, total, complete, certId, defaultName }: Props) {
  const { t } = useI18n();
  const ct = t.certificate;
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, " ");
    if (n.length < 2 || n.length > 80) return setErr(ct.badName);
    setBusy(true);
    setErr(null);
    const { data, error } = await createClient().rpc("claim_certificate", { list, recipient: n });
    if (error || typeof data !== "string") {
      setBusy(false);
      const m = error?.message ?? "";
      return setErr(m.includes("not_complete") ? ct.notComplete : m.includes("bad_name") ? ct.badName : ct.error);
    }
    router.push(`/certificate/${data}`);
  }

  const seal = (
    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl ${complete ? "beet-badge-glow bg-gradient-to-br from-rose-500 via-fuchsia-500 to-orange-400" : "bg-zinc-800 grayscale"}`} aria-hidden="true">
      🎓
    </span>
  );

  if (certId) {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 to-orange-400/10 p-5">
        {seal}
        <p className="min-w-0 flex-1 font-semibold">{ct.heading}</p>
        <Link href={`/certificate/${certId}`} className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">{ct.view} →</Link>
      </div>
    );
  }

  if (!complete) {
    return (
      <div className="mt-4 flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        {seal}
        <div>
          <p className="font-semibold">{ct.heading}</p>
          <p className="text-sm text-zinc-400">{ct.locked(total)}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={claim} className="mt-4 rounded-2xl border border-rose-500/40 bg-gradient-to-r from-rose-500/10 via-fuchsia-500/10 to-orange-400/10 p-5">
      <div className="flex items-center gap-4">
        {seal}
        <div>
          <p className="font-semibold">{ct.heading}</p>
          <p className="text-sm text-zinc-300">{ct.ready}</p>
        </div>
      </div>
      <label className="mt-4 block text-sm">
        <span className="mb-1.5 block font-medium text-zinc-200">{ct.nameLabel}</span>
        <div className="flex flex-wrap gap-2">
          <input value={name} onChange={(e) => { setName(e.target.value); setErr(null); }} maxLength={80} required
            className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-rose-500" />
          <button type="submit" disabled={busy} className="rounded-md bg-rose-600 px-4 py-2 font-medium text-white hover:bg-rose-500 disabled:opacity-50">
            {busy ? ct.claiming : ct.claim}
          </button>
        </div>
        <span className="mt-1 block text-xs text-zinc-500">{ct.nameHelp}</span>
      </label>
      {err && <p role="alert" className="mt-2 text-sm text-red-400">{err}</p>}
    </form>
  );
}
