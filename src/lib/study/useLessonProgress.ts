"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Completed lessons reuse the bootcamp checklist table: program "learn", one row per completed item.
// Like drafts, it is saved on this device at once and merged into the account when signed in.
const PROGRAM = "learn";
const LOCAL_KEY = "beetcode:checklist:learn";
const EVENT = "beet-lesson-progress";

const readLocal = (): string[] => {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]"); } catch { return []; }
};
const writeLocal = (ids: Set<string>) => {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify([...ids])); } catch {}
  window.dispatchEvent(new Event(EVENT));
};

let syncing: Promise<void> | null = null;

// Upload local ticks the account is missing and pull the account's ticks down, once per page load
function syncWithAccount() {
  syncing ??= (async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from("program_checklist").select("item_id").eq("program_slug", PROGRAM);
    if (error) return;
    const remote = new Set((data ?? []).map((r) => r.item_id as string));
    const local = readLocal();
    const missing = local.filter((id) => !remote.has(id));
    if (missing.length) {
      await supabase.from("program_checklist").upsert(missing.map((item_id) => ({ user_id: user.id, program_slug: PROGRAM, item_id })));
    }
    writeLocal(new Set([...remote, ...local]));
  })();
  return syncing;
}

export function useLessonProgress() {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const refresh = () => setDone(new Set(readLocal()));
    refresh();
    setReady(true);
    window.addEventListener(EVENT, refresh);
    syncWithAccount().catch(() => {});
    return () => window.removeEventListener(EVENT, refresh);
  }, []);

  const toggle = useCallback(async (id: string) => {
    const next = new Set(readLocal());
    const on = !next.has(id);
    if (on) next.add(id); else next.delete(id);
    writeLocal(next);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (on) await supabase.from("program_checklist").upsert({ user_id: user.id, program_slug: PROGRAM, item_id: id });
    else await supabase.from("program_checklist").delete().match({ program_slug: PROGRAM, item_id: id });
  }, []);

  return { done, ready, toggle };
}
