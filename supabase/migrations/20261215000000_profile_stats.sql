-- Profile page, part 2: community stats (views, solutions, discuss, reputation, each with a
-- "last week" count) and a submission calendar per year with the all-time max streak.

-- One row per viewer per profile per UTC day. Only signed-in visitors other than the owner count,
-- so the number can't be pumped by reloading or by scripts without accounts.
create table if not exists public.profile_views (
  profile_id uuid not null references auth.users (id) on delete cascade,
  viewer_id  uuid not null references auth.users (id) on delete cascade,
  day        date not null default (now() at time zone 'utc')::date,
  primary key (profile_id, viewer_id, day)
);
create index if not exists profile_views_day on public.profile_views (profile_id, day);
alter table public.profile_views enable row level security;
revoke all on public.profile_views from anon, authenticated;

create or replace function public.record_profile_view(handle text)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  owner uuid;
begin
  if me is null then return; end if;
  select p.user_id into owner from public.profiles p where p.username = lower(btrim(handle)) and p.is_public;
  if owner is null or owner = me then return; end if;
  insert into public.profile_views (profile_id, viewer_id) values (owner, me) on conflict do nothing;
end;
$$;
revoke all on function public.record_profile_view(text) from public, anon;
grant execute on function public.record_profile_view(text) to authenticated;

-- Community stats and calendar years, or null when the profile isn't visible to the caller.
--   solutions  = posts in a problem's Discuss tab
--   discuss    = forum posts + replies
--   reputation = upvotes received on the user's posts
create or replace function public.profile_stats(handle text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid;
  week timestamptz := now() - interval '7 days';
  result jsonb;
begin
  select p.user_id into uid from public.profiles p
  where p.username = lower(btrim(handle)) and (p.is_public or p.user_id = auth.uid());
  if uid is null then return null; end if;

  with days as (
    select distinct (created_at at time zone 'utc')::date as d from public.submissions where user_id = uid
  ), runs as (
    select count(*) as len from (select d, d - (row_number() over (order by d))::int as grp from days) x group by grp
  )
  select jsonb_build_object(
    'views',            (select count(*) from public.profile_views where profile_id = uid),
    'views_week',       (select count(*) from public.profile_views where profile_id = uid and day > (now() at time zone 'utc')::date - 7),
    'solutions',        (select count(*) from public.discussions where author_id = uid and problem_id is not null),
    'solutions_week',   (select count(*) from public.discussions where author_id = uid and problem_id is not null and created_at > week),
    'discuss',          (select count(*) from public.discussions where author_id = uid and category is not null)
                      + (select count(*) from public.discussion_replies where author_id = uid),
    'discuss_week',     (select count(*) from public.discussions where author_id = uid and category is not null and created_at > week)
                      + (select count(*) from public.discussion_replies where author_id = uid and created_at > week),
    'reputation',       (select count(*) from public.discussion_votes v join public.discussions x on x.id = v.discussion_id
                         where x.author_id = uid and v.user_id <> uid),
    'reputation_week',  (select count(*) from public.discussion_votes v join public.discussions x on x.id = v.discussion_id
                         where x.author_id = uid and v.user_id <> uid and v.created_at > week),
    'max_streak',       coalesce((select max(len) from runs), 0),
    'years',            coalesce((select jsonb_agg(y order by y desc) from (select distinct extract(year from d)::int as y from days) yy), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.profile_stats(text) from public;
grant execute on function public.profile_stats(text) to anon, authenticated;

-- Submissions per UTC day for one calendar year (yr) or, when yr is null, the past year.
create or replace function public.profile_activity(handle text, yr int default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(day, n), '{}'::jsonb)
  from (
    select (s.created_at at time zone 'utc')::date as day, count(*) as n
    from public.submissions s
    join public.profiles p on p.user_id = s.user_id
    where p.username = lower(btrim(handle)) and (p.is_public or p.user_id = auth.uid())
      and case when yr is null then s.created_at >= now() - interval '371 days'
               else extract(year from s.created_at at time zone 'utc') = yr end
    group by 1
  ) a;
$$;
revoke all on function public.profile_activity(text, int) from public;
grant execute on function public.profile_activity(text, int) to anon, authenticated;
