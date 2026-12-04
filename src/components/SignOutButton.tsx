"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

export default function SignOutButton() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <button
      className="hover:text-zinc-100"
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
