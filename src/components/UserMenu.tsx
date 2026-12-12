"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Avatar from "@/components/Avatar";
import SignOutButton from "@/components/SignOutButton";
import { useI18n } from "@/lib/i18n/client";

// Header avatar that opens a small account menu (email, settings, sign out).
export default function UserMenu({ username, email, avatar, initial }: { username: string | null; email: string; avatar: string | null; initial: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t.account.menu}
        aria-expanded={open}
        className="rounded-full ring-rose-500 ring-offset-2 ring-offset-zinc-950 hover:ring-2 focus-visible:ring-2 focus-visible:outline-none"
      >
        <Avatar src={avatar} initial={initial} size={32} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-zinc-800 bg-zinc-900 p-2 shadow-xl">
          <div className="flex items-center gap-3 border-b border-zinc-800 px-2 pb-3 pt-1">
            <Avatar src={avatar} initial={initial} size={40} />
            <span className="truncate text-sm text-zinc-200">{email}</span>
          </div>
          {username && (
            <Link href={`/u/${username}`} className="mt-1 block rounded-md px-2 py-2 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100">
              {t.profile.myProfile}
            </Link>
          )}
          <Link href="/achievements" className="block rounded-md px-2 py-2 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100">
            {t.achievements.nav}
          </Link>
          <Link href="/settings" className="block rounded-md px-2 py-2 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100">
            {t.account.settings}
          </Link>
          <SignOutButton className="block w-full rounded-md px-2 py-2 text-left text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100" />
        </div>
      )}
    </div>
  );
}
