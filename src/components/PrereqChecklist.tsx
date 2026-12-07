"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";
import type { ChecklistItem } from "@/lib/bootcamp";

const localKey = (slug: string) => `beetcode:checklist:${slug}`;

// Pre-work checklist. Like code drafts: saved on this device at once, and to the account when signed in.
export default function PrereqChecklist({ programSlug, items, signedIn }: {
  programSlug: string; items: ChecklistItem[]; signedIn: boolean;
}) {
  const { locale, t } = useI18n();
  const supabase = useRef(createClient()).current;
  const [done, setDone] = useState<Set<string>>(new Set());
  const [synced, setSynced] = useState(false);
  const userId = useRef<string | null>(null);

  const saveLocal = (next: Set<string>) => {
    try { localStorage.setItem(localKey(programSlug), JSON.stringify([...next])); } catch {}
  };

  useEffect(() => {
    let local: string[] = [];
    try { local = JSON.parse(localStorage.getItem(localKey(programSlug)) ?? "[]"); } catch {}
    const ids = new Set(items.map((i) => i.id));
    setDone(new Set(local.filter((id) => ids.has(id))));
    if (!signedIn) return;

    // Merge with the account: anything ticked on this device but not yet saved is uploaded
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      userId.current = user.id;
      const { data, error } = await supabase.from("program_checklist").select("item_id").eq("program_slug", programSlug);
      if (error) return;
      const remote = new Set((data ?? []).map((r) => r.item_id as string));
      const missing = local.filter((id) => ids.has(id) && !remote.has(id));
      if (missing.length) {
        await supabase.from("program_checklist").upsert(
          missing.map((item_id) => ({ user_id: user.id, program_slug: programSlug, item_id })),
        );
      }
      const merged = new Set([...remote, ...missing].filter((id) => ids.has(id)));
      setDone(merged);
      saveLocal(merged);
      setSynced(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggle(id: string) {
    const next = new Set(done);
    const on = !next.has(id);
    if (on) next.add(id); else next.delete(id);
    setDone(next);
    saveLocal(next);
    if (!userId.current) return;
    const { error } = on
      ? await supabase.from("program_checklist").upsert({ user_id: userId.current, program_slug: programSlug, item_id: id })
      : await supabase.from("program_checklist").delete().match({ program_slug: programSlug, item_id: id });
    setSynced(!error);
  }

  const count = items.filter((i) => done.has(i.id)).length;
  const pct = items.length ? (100 * count) / items.length : 0;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-semibold">{t.bootcamp.checklistTitle}</h2>
        <span className="font-mono text-sm text-zinc-400">{t.bootcamp.checklistDone(count, items.length)}</span>
      </div>
      <p className="mt-1 text-sm text-zinc-400">{t.bootcamp.checklistIntro}</p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {items.map((item) => {
          const checked = done.has(item.id);
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-zinc-800/60">
                <input type="checkbox" checked={checked} onChange={() => toggle(item.id)} className="peer sr-only" />
                <span
                  aria-hidden
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-500 ${
                    checked ? "border-rose-500 bg-rose-500 text-zinc-950" : "border-zinc-600"
                  }`}
                >
                  {checked && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                  )}
                </span>
                <span className={checked ? "text-zinc-500 line-through" : "text-zinc-200"}>{item.label[locale]}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-zinc-500">{synced ? t.bootcamp.checklistSaved : signedIn ? t.problem.save.local : t.bootcamp.checklistLocal}</p>
    </div>
  );
}
