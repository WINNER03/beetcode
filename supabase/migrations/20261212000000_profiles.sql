-- Public profiles: /u/<username> shows a user's solved problems, streaks, badges and activity.
-- Profiles are public by default (like LeetCode) and can be made private in Settings. Visitors only
-- ever see the data returned by public_profile(), never the tables, and never an email address.

create table public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  bio        text not null default '' check (char_length(bio) <= 200),
  location   text not null default '' check (char_length(location) <= 60),
  website    text not null default '' check (website = '' or (website ~ '^https?://[^\s]+$' and char_length(website) <= 200)),
  is_public  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username, bio, location, website, is_public) on public.profiles to authenticated;

create or replace function public.profiles_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.username := lower(new.username);
  return new;
end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.profiles_touch();

-- A free username for a new profile: the GitHub handle or name, else "beetcoder". Never the email.
create or replace function public.make_username(uid uuid, meta jsonb)
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  base text := btrim(regexp_replace(lower(coalesce(nullif(meta->>'user_name', ''), nullif(meta->>'full_name', ''), '')), '[^a-z0-9]+', '-', 'g'), '-');
  candidate text;
  n int := 0;
begin
  base := btrim(left(base, 24), '-');
  if char_length(base) < 3 then base := 'beetcoder'; end if;
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := base || '-' || left(md5(uid::text || n::text), 4);
  end loop;
  return candidate;
end;
$$;
revoke all on function public.make_username(uuid, jsonb) from public, anon, authenticated;

-- Every new account gets a profile
create or replace function public.profiles_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, username)
  values (new.id, public.make_username(new.id, new.raw_user_meta_data))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.profiles_on_signup() from public, anon, authenticated;
create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute function public.profiles_on_signup();

-- Existing accounts. People who opted out of the leaderboard start private.
do $$
declare r record;
begin
  for r in select id, raw_user_meta_data from auth.users order by created_at loop
    insert into public.profiles (user_id, username, is_public)
    values (r.id, public.make_username(r.id, r.raw_user_meta_data),
            not exists (select 1 from public.leaderboard_optout o where o.user_id = r.id))
    on conflict (user_id) do nothing;
  end loop;
end;
$$;

-- The caller's own profile, created on the spot if it is somehow missing
create or replace function public.my_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  row public.profiles;
begin
  if uid is null then return null; end if;
  select * into row from public.profiles where user_id = uid;
  if not found then
    insert into public.profiles (user_id, username)
    select uid, public.make_username(uid, u.raw_user_meta_data) from auth.users u where u.id = uid
    returning * into row;
  end if;
  return row;
end;
$$;
revoke all on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;

-- Everything the profile page shows, or null if there is no such public profile.
-- The owner can always see their own profile (is_me), even while it is private.
create or replace function public.public_profile(handle text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  prof record;
  uid uuid;
  today date := (now() at time zone 'utc')::date;
  result jsonb;
begin
  select p.*, u.raw_user_meta_data as meta, u.created_at as joined
    into prof
  from public.profiles p join auth.users u on u.id = p.user_id
  where p.username = lower(btrim(handle));
  if not found or (not prof.is_public and prof.user_id is distinct from auth.uid()) then
    return null;
  end if;
  uid := prof.user_id;

  with acc as (
    select s.problem_id, min(s.created_at) as first_at from public.submissions s
    where s.user_id = uid and s.status = 'accepted' group by s.problem_id
  ),
  scored as (
    select f.user_id, sum(case p.difficulty when 'easy' then 1 when 'medium' then 3 else 5 end) as points, count(*) as solved
    from (select distinct s.user_id, s.problem_id from public.submissions s where s.status = 'accepted') f
    join public.problems p on p.id = f.problem_id
    where not exists (select 1 from public.leaderboard_optout o where o.user_id = f.user_id)
    group by f.user_id
  ),
  me_score as (select points, solved from scored where user_id = uid),
  d as (select day from public.daily_completions where user_id = uid),
  g as (select day, day - (row_number() over (order by day))::int as grp from d),
  runs as (select max(day) as last_day, count(*)::int as len from g group by grp)
  select jsonb_build_object(
    'username', prof.username,
    'name', public.public_name(uid, prof.meta),
    'avatar', public.public_avatar(prof.meta),
    'bio', prof.bio, 'location', prof.location, 'website', prof.website,
    'is_public', prof.is_public,
    'is_me', coalesce(uid = auth.uid(), false),
    'joined', prof.joined,
    'solved_ids', coalesce((select jsonb_agg(problem_id order by problem_id) from acc), '[]'::jsonb),
    'points', coalesce((select points from me_score), 0),
    'rank', (select 1 + count(*) from scored s, me_score m where s.points > m.points or (s.points = m.points and s.solved > m.solved)),
    'ranked', exists (select 1 from me_score),
    'submissions', (select count(*) from public.submissions where user_id = uid),
    'accepted', (select count(*) from public.submissions where user_id = uid and status = 'accepted'),
    'languages', coalesce((
      select jsonb_agg(jsonb_build_object('language', language, 'solved', n) order by n desc)
      from (select language, count(distinct problem_id) as n from public.submissions
            where user_id = uid and status = 'accepted' group by language) l), '[]'::jsonb),
    'activity', coalesce((
      select jsonb_object_agg(day, n)
      from (select (created_at at time zone 'utc')::date as day, count(*) as n from public.submissions
            where user_id = uid and created_at >= now() - interval '371 days' group by 1) a), '{}'::jsonb),
    'recent', coalesce((
      select jsonb_agg(z.obj order by z.at desc)
      from (
        select jsonb_build_object('slug', p.slug, 'title', p.title, 'difficulty', p.difficulty, 'language', r.language, 'at', r.created_at) as obj,
               r.created_at as at
        from (select distinct on (problem_id) problem_id, language, created_at from public.submissions
              where user_id = uid and status = 'accepted' order by problem_id, created_at desc) r
        join public.problems p on p.id = r.problem_id
        order by r.created_at desc
        limit 15
      ) z), '[]'::jsonb),
    'streak', jsonb_build_object(
      'current', coalesce((select len from runs where last_day >= today - 1 order by last_day desc limit 1), 0),
      'best', coalesce((select max(len) from runs), 0),
      'total', (select count(*) from d))
  ) into result;
  return result;
end;
$$;
revoke all on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;

-- Leaderboard rows now carry the username of public profiles, so names can link to them
drop function if exists public.leaderboard(text, int);
create function public.leaderboard(period text default 'all', max_rows int default 100)
returns table (rank bigint, is_me boolean, name text, avatar text, solved bigint, easy bigint, medium bigint, hard bigint, points bigint, username text)
language sql
stable
security definer
set search_path = public
as $$
  with firsts as (
    select s.user_id, s.problem_id, min(s.created_at) as first_at
    from public.submissions s
    where s.status = 'accepted'
    group by s.user_id, s.problem_id
  ), scored as (
    select f.user_id,
      count(*) as solved,
      count(*) filter (where p.difficulty = 'easy') as easy,
      count(*) filter (where p.difficulty = 'medium') as medium,
      count(*) filter (where p.difficulty = 'hard') as hard,
      sum(case p.difficulty when 'easy' then 1 when 'medium' then 3 else 5 end) as points,
      max(f.first_at) as last_at
    from firsts f
    join public.problems p on p.id = f.problem_id
    where period <> 'week' or f.first_at >= now() - interval '7 days'
    group by f.user_id
  ), ranked as (
    select sc.*, rank() over (order by sc.points desc, sc.solved desc) as rnk
    from scored sc
    where not exists (select 1 from public.leaderboard_optout o where o.user_id = sc.user_id)
  )
  select r.rnk, r.user_id = auth.uid(), public.public_name(u.id, u.raw_user_meta_data), public.public_avatar(u.raw_user_meta_data),
         r.solved, r.easy, r.medium, r.hard, r.points,
         (select pr.username from public.profiles pr where pr.user_id = r.user_id and pr.is_public)
  from ranked r
  join auth.users u on u.id = r.user_id
  where r.rnk <= least(greatest(max_rows, 1), 500) or r.user_id = auth.uid()
  order by r.rnk, r.last_at
$$;
grant execute on function public.leaderboard(text, int) to anon, authenticated;
