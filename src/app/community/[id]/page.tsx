import { notFound } from "next/navigation";
import DiscussionThread from "@/components/community/DiscussionThread";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data } = /^\d+$/.test(id)
    ? await supabase.from("discussions").select("title").eq("id", Number(id)).maybeSingle()
    : { data: null };
  return { title: `${data?.title ?? t.community.title} · Beetcode` };
}

export default async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <DiscussionThread id={Number(id)} backHref="/community" loginNext={`/community/${id}`} />
    </main>
  );
}
