import type { User } from "@supabase/supabase-js";

export const AVATAR_BUCKET = "avatars";

// The picture to show: the one uploaded on Beetcode, else the GitHub picture, else none (initial letter).
export function avatarUrl(user: Pick<User, "user_metadata"> | null): string | null {
  const meta = user?.user_metadata ?? {};
  const url = meta.beet_avatar_url ?? meta.avatar_url;
  return typeof url === "string" && url.startsWith("https://") ? url : null;
}

export function avatarInitial(user: Pick<User, "email" | "user_metadata"> | null): string {
  const name: string = user?.user_metadata?.full_name || user?.user_metadata?.user_name || user?.email || "?";
  return name.trim()[0]?.toUpperCase() ?? "?";
}
