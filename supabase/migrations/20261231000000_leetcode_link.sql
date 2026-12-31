-- Optional link to the learner's public LeetCode profile. Only the username is stored: Beetcode reads that
-- profile's public stats on the server (cached), and never asks for a LeetCode password or session.

alter table public.profiles
  add column if not exists leetcode_username text not null default ''
  check (leetcode_username = '' or leetcode_username ~ '^[A-Za-z0-9_-]{1,40}$');

grant update (leetcode_username) on public.profiles to authenticated;

-- The linked LeetCode username of a profile, with the same visibility as the profile itself:
-- public profiles for everyone, private ones only for their owner.
create or replace function public.profile_leetcode(handle text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select nullif(p.leetcode_username, '')
  from public.profiles p
  where p.username = lower(btrim(handle))
    and (p.is_public or p.user_id = auth.uid());
$$;
revoke all on function public.profile_leetcode(text) from public;
grant execute on function public.profile_leetcode(text) to anon, authenticated;
