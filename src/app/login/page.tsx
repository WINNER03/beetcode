"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useI18n();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // Return to where the user came from (e.g. a problem page), only allowing local paths
  const nextPath = () => {
    const n = new URLSearchParams(location.search).get("next") ?? "/";
    return n.startsWith("/") && !n.startsWith("//") ? n : "/";
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error } = mode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}` },
        });
    setLoading(false);
    if (error) return setError((error.code && t.login.errors[error.code]) || t.login.errors.default);
    // Email confirmation is on: sign-up succeeds without a session until the link in the email is clicked
    if (!data.session) return setSentTo(email);
    router.push(nextPath());
    router.refresh();
  }

  async function github() {
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}` },
    });
  }

  if (sentTo) {
    return (
      <main className="mx-auto mt-20 max-w-sm px-5">
        <h1 className="mb-4 text-2xl font-semibold">{t.login.checkEmail}</h1>
        <p className="text-zinc-300">{t.login.checkEmailBody(sentTo)}</p>
        <p className="mt-3 text-sm text-zinc-500">{t.login.checkSpam}</p>
        <button
          className="mt-6 text-sm text-rose-400"
          onClick={() => { setSentTo(null); setMode("signin"); setPassword(""); }}
        >
          {t.login.backToSignIn}
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto mt-20 max-w-sm px-5">
      <h1 className="mb-6 text-2xl font-semibold">
        {mode === "signin" ? t.login.welcome : t.login.create}
      </h1>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="email" required placeholder={t.login.email} value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 outline-none focus:border-rose-500"
        />
        <input
          type="password" required minLength={6} placeholder={t.login.password} value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 outline-none focus:border-rose-500"
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          disabled={loading}
          className="w-full rounded-md bg-rose-600 py-2 font-medium hover:bg-rose-500 disabled:opacity-50"
        >
          {loading ? "..." : mode === "signin" ? t.login.signIn : t.login.signUp}
        </button>
      </form>
      <button onClick={github} className="mt-3 w-full rounded-md border border-zinc-700 py-2 hover:bg-zinc-900">
        {t.login.github}
      </button>
      <p className="mt-5 text-center text-sm text-zinc-400">
        {mode === "signin" ? t.login.newHere : t.login.haveAccount}
        <button className="text-rose-400" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
          {mode === "signin" ? t.login.createAccount : t.login.signIn}
        </button>
      </p>
    </main>
  );
}
