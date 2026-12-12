-- Daily challenge: one problem a day for everyone (the day changes at 00:00 UTC, like LeetCode),
-- a record of the days each user solved it, and streak stats.

-- Which problem is the daily challenge on a given UTC day. The problem set is dealt like a shuffled
-- deck: every problem comes up once before any repeats, and each pass uses a new shuffle.
create or replace function public.daily_problem_id(d date)
returns int
language sql
stable
set search_path = public
as $$
  with n as (select count(*)::int as n from public.problems),
       k as (select (d - date '2026-01-01') as k),
       deck as (
         select p.id,
                row_number() over (order by md5(((select k from k) / (select n from n))::text || ':' || p.slug)) - 1 as pos
         from public.problems p
       )
  select id from deck where pos = (select k from k) % greatest((select n from n), 1)
$$;

-- Days a user solved that day's challenge. Written only by the trigger below.
create table public.daily_completions (
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  day        date not null,
  problem_id int  not null references public.problems(id) on delete cascade,
  solved_at  timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.daily_completions enable row level security;
create policy "read own daily completions" on public.daily_completions
  for select using (auth.uid() = user_id);
revoke insert, update, delete on public.daily_completions from anon, authenticated;

-- An accepted submission of today's problem completes today's challenge
create or replace function public.daily_on_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (new.created_at at time zone 'utc')::date;
begin
  if new.status = 'accepted' and new.problem_id = public.daily_problem_id(today) then
    insert into public.daily_completions (user_id, day, problem_id, solved_at)
    values (new.user_id, today, new.problem_id, new.created_at)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.daily_on_submission() from public, anon, authenticated;

create trigger submissions_daily after insert on public.submissions
  for each row execute function public.daily_on_submission();

-- Today's challenge, plus the caller's streaks when signed in:
-- { day, ends_at, problem: {id, slug, title, difficulty}, me: {solved_today, streak, best_streak, total, days[]} | null }
-- A streak survives until the end of the day after the last completion (today may still be ahead of you).
create or replace function public.daily_challenge()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  prob jsonb;
  me jsonb := null;
begin
  select jsonb_build_object('id', p.id, 'slug', p.slug, 'title', p.title, 'difficulty', p.difficulty)
    into prob
  from public.problems p where p.id = public.daily_problem_id(today);

  if uid is not null then
    with d as (select day from public.daily_completions where user_id = uid),
         g as (select day, day - (row_number() over (order by day))::int as grp from d),
         runs as (select max(day) as last_day, count(*)::int as len from g group by grp)
    select jsonb_build_object(
      'solved_today', exists (select 1 from d where day = today),
      'streak', coalesce((select len from runs where last_day >= today - 1 order by last_day desc limit 1), 0),
      'best_streak', coalesce((select max(len) from runs), 0),
      'total', (select count(*) from d),
      'days', coalesce((select jsonb_agg(day order by day) from d where day > today - 400), '[]'::jsonb)
    ) into me;
  end if;

  return jsonb_build_object(
    'day', today,
    'ends_at', ((today + 1)::timestamp at time zone 'utc'),
    'problem', prob,
    'me', me
  );
end;
$$;
revoke all on function public.daily_challenge() from public;
grant execute on function public.daily_challenge() to anon, authenticated;
revoke all on function public.daily_problem_id(date) from public;
grant execute on function public.daily_problem_id(date) to anon, authenticated;
