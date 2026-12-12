import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { avatarUrl, avatarInitial } from "@/lib/avatar";
import AvatarUploader from "@/components/AvatarUploader";
import LeaderboardToggle from "@/components/LeaderboardToggle";
import ProfileEditor from "@/components/profile/ProfileEditor";

export const metadata = { title: "Account settings · Beetcode" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/settings");
  const { locale, t } = await getI18n();

  const memberSince = new Date(user.created_at).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="mb-8 text-2xl font-semibold">{t.account.title}</h1>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-400">{t.account.photo}</h2>
        <AvatarUploader
          userId={user.id}
          current={avatarUrl(user)}
          uploaded={typeof user.user_metadata?.beet_avatar_url === "string"}
          initial={avatarInitial(user)}
        />
      </section>

      <section id="profile" className="mt-6 scroll-mt-24 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-400">{t.profile.section}</h2>
        <ProfileEditor />
      </section>

      <section className="mt-6 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6 text-sm">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-400">{t.account.leaderboard}</h2>
        <LeaderboardToggle />
      </section>

      <section className="mt-6 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3">
          <dt className="text-zinc-400">{t.account.email}</dt>
          <dd className="truncate">{user.email}</dd>
          <dt className="text-zinc-400">{t.account.memberSince}</dt>
          <dd>{memberSince}</dd>
        </dl>
      </section>
    </main>
  );
}
