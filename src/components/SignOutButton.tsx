"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

export default function SignOutButton({ className = "hover:text-zinc-100" }: { className?: string }) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <button
      className={className}
      onClick={async () => {
        await createClient().auth.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {t.nav.signOut}
    </button>
  );
}
