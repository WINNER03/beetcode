"use client";

// Settings: username, bio, location, website, linked LeetCode profile and public/private for /u/<username>.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";
import { USERNAME_RE } from "@/lib/profile";
import { leetcodeUsernameFrom } from "@/lib/leetcode/parse";

type Form = { username: string; bio: string; location: string; website: string; leetcode: string; is_public: boolean };

const input = "w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-rose-500";

export default function ProfileEditor() {
  const { t } = useI18n();
  const p = t.profile;
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [saved, setSaved] = useState<string | null>(null); // username as last saved
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    createClient().rpc("my_profile").single().then(({ data }) => {
      const d = data as (Omit<Form, "leetcode"> & { leetcode_username?: string }) | null;
      if (!d) return;
      setForm({ username: d.username, bio: d.bio ?? "", location: d.location ?? "", website: d.website ?? "", leetcode: d.leetcode_username ?? "", is_public: d.is_public });
      setSaved(d.username);
    });
  }, []);

  if (!form) return <div className="h-48 animate-pulse rounded-md bg-zinc-800/50" />;

  const set = (patch: Partial<Form>) => { setForm({ ...form, ...patch }); setMsg(null); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const username = form.username.trim().toLowerCase();
    const website = form.website.trim();
    if (!USERNAME_RE.test(username)) return setMsg({ ok: false, text: p.invalidUsername });
    if (website && !/^https?:\/\/\S+$/i.test(website)) return setMsg({ ok: false, text: p.invalidWebsite });
    const leetcode = leetcodeUsernameFrom(form.leetcode);
    if (leetcode === null) return setMsg({ ok: false, text: p.lc.invalid });
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return; }
    const { error } = await supabase.from("profiles").update({
      username, bio: form.bio.trim(), location: form.location.trim(), website, leetcode_username: leetcode, is_public: form.is_public,
    }).eq("user_id", user.id);
    setBusy(false);
    if (error) {
      const text = error.code === "23505" ? p.taken
        : error.code === "23514" ? (error.message.includes("website") ? p.invalidWebsite : error.message.includes("leetcode") ? p.lc.invalid : p.invalidUsername)
        : p.error;
      return setMsg({ ok: false, text });
    }
    setForm({ ...form, username, website, leetcode });
    setSaved(username);
    setMsg({ ok: true, text: p.saved });
    router.refresh(); // the header menu links to the new username
  }

  return (
    <form onSubmit={save} className="space-y-4 text-sm">
      <label className="block">
        <span className="mb-1.5 block font-medium text-zinc-200">{p.username}</span>
        <span className="flex items-center rounded-md border border-zinc-700 bg-zinc-950 focus-within:border-rose-500">
          <span className="pl-3 text-zinc-500">/u/</span>
          <input value={form.username} onChange={(e) => set({ username: e.target.value.toLowerCase() })} maxLength={30}
            autoComplete="off" spellCheck={false} className="w-full bg-transparent py-2 pr-3 text-zinc-100 outline-none" />
        </span>
        <span className="mt-1 block text-xs text-zinc-500">{p.usernameHelp}</span>
      </label>
      <label className="block">
        <span className="mb-1.5 flex justify-between font-medium text-zinc-200">{p.bio}<span className="text-xs font-normal text-zinc-500">{form.bio.length}/200</span></span>
        <textarea value={form.bio} onChange={(e) => set({ bio: e.target.value })} maxLength={200} rows={3}
          placeholder={p.bioPlaceholder} className={`${input} resize-none`} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-medium text-zinc-200">{p.location}</span>
          <input value={form.location} onChange={(e) => set({ location: e.target.value })} maxLength={60} className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-medium text-zinc-200">{p.website}</span>
          <input value={form.website} onChange={(e) => set({ website: e.target.value })} maxLength={200} type="url"
            placeholder="https://" className={input} />
          <span className="mt-1 block text-xs text-zinc-500">{p.websiteHelp}</span>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block font-medium text-zinc-200">{p.lc.field}</span>
        <span className="flex items-center rounded-md border border-zinc-700 bg-zinc-950 focus-within:border-rose-500">
          <span className="whitespace-nowrap pl-3 text-zinc-500">leetcode.com/u/</span>
          <input value={form.leetcode} onChange={(e) => set({ leetcode: e.target.value })} maxLength={120}
            autoComplete="off" spellCheck={false} className="w-full bg-transparent py-2 pr-3 text-zinc-100 outline-none" />
        </span>
        <span className="mt-1 block text-xs text-zinc-500">{p.lc.fieldHelp}</span>
      </label>
      <div className="flex items-start justify-between gap-6 border-t border-zinc-800 pt-4">
        <span>
          <span className="block font-medium text-zinc-100">{p.publicToggle}</span>
          <span className="mt-1 block text-zinc-400">{p.publicHelp}</span>
        </span>
        <button type="button" role="switch" aria-checked={form.is_public} aria-label={p.publicToggle} onClick={() => set({ is_public: !form.is_public })}
          className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition ${form.is_public ? "bg-rose-600" : "bg-zinc-700"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${form.is_public ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={busy} className="rounded-md bg-rose-600 px-4 py-2 font-medium text-white hover:bg-rose-500 disabled:opacity-50">
          {busy ? p.saving : p.save}
        </button>
        {msg && <span role="status" className={msg.ok ? "text-emerald-400" : "text-red-400"}>{msg.text}</span>}
        {saved && <Link href={`/u/${saved}`} className="ml-auto text-rose-400 hover:underline">{p.view}</Link>}
      </div>
    </form>
  );
}
