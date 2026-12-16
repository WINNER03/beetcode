import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { DATE_LOCALE } from "@/lib/i18n/config";
import { CERT_ID_RE, type Certificate } from "@/lib/certificates";
import CertificateView from "@/components/certificate/CertificateView";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function load(id: string) {
  if (!CERT_ID_RE.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("certificate", { cid: id });
  return (data as Certificate | null) ?? null;
}

export async function generateMetadata({ params }: Params) {
  const { id } = await params;
  const c = await load(id);
  if (!c) return { title: "Beetcode" };
  const { t } = await getI18n();
  return { title: `${t.certificate.pageTitle(c.recipient, c.list_title)} · Beetcode`, description: t.certificate.body(c.problems, c.list_title) };
}

export default async function CertificatePage({ params }: Params) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  const { locale, t } = await getI18n();
  const date = new Date(c.issued_at).toLocaleDateString(DATE_LOCALE[locale], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "beetcode-two.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/certificate/${c.id}`;
  const ct = t.certificate;
  // The owner always gets a link to their own profile, even while it is private (RLS lets them read their row)
  let profileHandle = c.username;
  if (!profileHandle && c.is_mine) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: me } = await supabase.from("profiles").select("username").eq("user_id", user.id).maybeSingle();
      profileHandle = (me?.username as string | undefined) ?? null;
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="beet-rise flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white" aria-hidden="true">✓</span>
        <p className="min-w-0 flex-1">
          <span className="font-semibold text-emerald-300">{ct.verified}</span>
          <span className="text-zinc-300"> · {ct.verifiedNote(c.recipient, c.list_title, date)}</span>
        </p>
        {profileHandle && (
          <Link href={`/u/${profileHandle}`} className="text-rose-400 hover:underline">
            {c.is_mine ? t.profile.myProfile : ct.viewProfile} →
          </Link>
        )}
      </div>

      <CertificateView
        cert={c}
        date={date}
        url={url}
        verifyUrl={`${host}/certificate/${c.id}`}
        text={{ heading: ct.heading, certifies: ct.certifies, issued: ct.issued, certId: ct.certId, verify: ct.verify }}
      />
    </main>
  );
}
