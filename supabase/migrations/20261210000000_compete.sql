-- Beetcode: Compete (leaderboard, timed assessments, versus mode)
-- Everything is scored from public.submissions, which only the run-code edge function writes.

-- Public name and picture for a user: full name, GitHub username, or "Beetcoder" plus a short id. Never the email.
create or replace function public.public_name(uid uuid, meta jsonb)
returns text
language sql
immutable
as $$
  select left(coalesce(
    nullif(btrim(meta->>'full_name'), ''),
    nullif(btrim(meta->>'user_name'), ''),
    'Beetcoder ' || left(uid::text, 4)
  ), 60)
$$;

create or replace function public.public_avatar(meta jsonb)
returns text
language sql
immutable
as $$
  select case when url like 'https://%' then url end
  from (select coalesce(meta->>'beet_avatar_url', meta->>'avatar_url') as url) x
$$;

-- ======================================================================= leaderboard
-- Users who do not want to appear on the leaderboard
create table public.leaderboard_optout (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.leaderboard_optout enable row level security;
create policy "own optout" on public.leaderboard_optout for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Points for each problem the first time it is solved: easy 1, medium 3, hard 5.
-- period 'week' counts problems first solved in the last 7 days. The caller's own row is always included.
create or replace function public.leaderboard(period text default 'all', max_rows int default 100)
returns table (rank bigint, is_me boolean, name text, avatar text, solved bigint, easy bigint, medium bigint, hard bigint, points bigint)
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
         r.solved, r.easy, r.medium, r.hard, r.points
  from ranked r
  join auth.users u on u.id = r.user_id
  where r.rnk <= least(greatest(max_rows, 1), 500) or r.user_id = auth.uid()
  order by r.rnk, r.last_at
$$;
grant execute on function public.leaderboard(text, int) to anon, authenticated;

-- ======================================================================= assessments
-- A timed practice assessment. Problems are picked by the app; results come from the user's own submissions.
create table public.assessments (
  id           bigserial primary key,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('quick', 'standard', 'hard')),
  problem_ids  int[] not null check (cardinality(problem_ids) between 1 and 4),
  duration_min int not null check (duration_min between 10 and 180),
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index on public.assessments(user_id, started_at desc);
alter table public.assessments enable row level security;
create policy "own assessments" on public.assessments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, update on public.assessments from anon, authenticated;
grant insert (kind, problem_ids, duration_min) on public.assessments to authenticated;
grant update (finished_at) on public.assessments to authenticated;

-- ======================================================================= versus
-- Two players race on the same problem; the first accepted submission wins.
-- Clients never touch the table directly: everything goes through the functions below,
-- so the problem stays hidden until the match starts.
create table public.versus_matches (
  id           bigserial primary key,
  code         text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  difficulty   difficulty not null,
  problem_id   int references public.problems(id) on delete cascade,  -- picked when the guest joins
  duration_min int not null,
  host_id      uuid not null references auth.users(id) on delete cascade,
  guest_id     uuid references auth.users(id) on delete cascade,
  status       text not null default 'waiting' check (status in ('waiting', 'active', 'finished', 'cancelled')),
  created_at   timestamptz not null default now(),
  started_at   timestamptz,
  finished_at  timestamptz,
  winner_id    uuid references auth.users(id) on delete set null
);
create index on public.versus_matches(host_id);
create index on public.versus_matches(guest_id);
create index on public.versus_matches(problem_id) where status = 'active';
alter table public.versus_matches enable row level security;
revoke all on public.versus_matches from anon, authenticated;

-- Host creates a room for a difficulty; the problem is picked when someone joins
create or replace function public.create_versus(diff text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  new_code text;
begin
  if uid is null then raise exception 'sign_in'; end if;
  if diff not in ('easy', 'medium', 'hard') then raise exception 'bad_difficulty'; end if;
  if (select count(*) from public.versus_matches where host_id = uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many';
  end if;
  if not exists (select 1 from public.problems where difficulty = diff::difficulty) then raise exception 'no_problem'; end if;
  insert into public.versus_matches (difficulty, duration_min, host_id)
  values (diff::difficulty, case diff when 'easy' then 15 when 'medium' then 25 else 40 end, uid)
  returning code into new_code;
  return new_code;
end;
$$;

-- Guest joins with the code; the race starts 5 seconds later on a random problem of the room's
-- difficulty, preferring one that neither player has solved before (so nobody can paste an old answer)
create or replace function public.join_versus(match_code text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  m public.versus_matches;
  pid int;
begin
  if uid is null then raise exception 'sign_in'; end if;
  select * into m from public.versus_matches where code = upper(btrim(match_code)) for update;
  if m.id is null then raise exception 'not_found'; end if;
  if uid in (m.host_id, m.guest_id) then return m.code; end if;
  if m.status <> 'waiting' or m.created_at < now() - interval '1 hour' then raise exception 'not_open'; end if;
  select p.id into pid
  from public.problems p
  where p.difficulty = m.difficulty
  order by exists (
    select 1 from public.submissions s
    where s.problem_id = p.id and s.status = 'accepted' and s.user_id in (m.host_id, uid)
  ), random()
  limit 1;
  update public.versus_matches
    set guest_id = uid, problem_id = pid, status = 'active', started_at = now() + interval '5 seconds'
    where id = m.id;
  return m.code;
end;
$$;

-- Host cancels a room nobody joined, or either player resigns an active match (the other wins)
create or replace function public.leave_versus(match_code text)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  m public.versus_matches;
begin
  select * into m from public.versus_matches where code = upper(btrim(match_code)) for update;
  if m.id is null or uid is null or uid not in (m.host_id, coalesce(m.guest_id, m.host_id)) then raise exception 'not_found'; end if;
  if m.status = 'waiting' then
    update public.versus_matches set status = 'cancelled', finished_at = now() where id = m.id;
  elsif m.status = 'active' then
    update public.versus_matches
      set status = 'finished', finished_at = now(),
          winner_id = case when uid = m.host_id then m.guest_id else m.host_id end
      where id = m.id;
  end if;
end;
$$;

-- Everything the room page needs. Only participants see the problem, and only once the race has started.
-- Before joining, anyone signed in gets just the host's name, the difficulty and whether the room is open.
create or replace function public.versus_state(match_code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  m public.versus_matches;
  p public.problems;
  ends timestamptz;
  players jsonb;
  open boolean;
begin
  select * into m from public.versus_matches where code = upper(btrim(match_code));
  if m.id is null or uid is null then return null; end if;

  -- Expire stale rooms and races that ran out of time (a draw)
  if m.status = 'waiting' and m.created_at < now() - interval '1 hour' then
    update public.versus_matches set status = 'cancelled', finished_at = now() where id = m.id returning * into m;
  elsif m.status = 'active' and now() > m.started_at + make_interval(mins => m.duration_min) then
    update public.versus_matches set status = 'finished', finished_at = m.started_at + make_interval(mins => m.duration_min)
      where id = m.id returning * into m;
  end if;

  open := m.status = 'waiting';
  if uid not in (m.host_id, coalesce(m.guest_id, m.host_id)) then
    return jsonb_build_object(
      'code', m.code, 'status', m.status, 'difficulty', m.difficulty, 'duration_min', m.duration_min,
      'role', 'visitor', 'open', open,
      'host', (select public.public_name(u.id, u.raw_user_meta_data) from auth.users u where u.id = m.host_id)
    );
  end if;

  ends := m.started_at + make_interval(mins => m.duration_min);
  select coalesce(jsonb_agg(x order by x->>'role'), '[]'::jsonb) into players from (
    select jsonb_build_object(
      'role', case when u.id = m.host_id then 'host' else 'guest' end,
      'is_me', u.id = uid,
      'name', public.public_name(u.id, u.raw_user_meta_data),
      'avatar', public.public_avatar(u.raw_user_meta_data),
      'attempts', (
        select count(*) from public.submissions s
        where s.user_id = u.id and s.problem_id = m.problem_id
          and m.started_at is not null and s.created_at >= m.started_at and s.created_at <= coalesce(m.finished_at, ends)
      ),
      'best', (
        select max(s.passed::float / nullif(s.total, 0)) from public.submissions s
        where s.user_id = u.id and s.problem_id = m.problem_id
          and m.started_at is not null and s.created_at >= m.started_at and s.created_at <= coalesce(m.finished_at, ends)
      )
    ) as x
    from auth.users u
    where u.id in (m.host_id, m.guest_id)
  ) t;

  if m.started_at is not null and now() >= m.started_at then
    select * into p from public.problems where id = m.problem_id;
  end if;

  return jsonb_build_object(
    'code', m.code, 'status', m.status, 'difficulty', m.difficulty, 'duration_min', m.duration_min,
    'role', case when uid = m.host_id then 'host' else 'guest' end, 'open', open,
    'now', now(), 'started_at', m.started_at, 'ends_at', ends, 'finished_at', m.finished_at,
    'winner', case when m.winner_id is null then null when m.winner_id = uid then 'me' else 'opponent' end,
    'problem', case when p.id is null then null else jsonb_build_object('slug', p.slug, 'title', p.title) end,
    'players', players
  );
end;
$$;

-- My recent matches, for the Compete page
create or replace function public.my_versus(max_rows int default 10)
returns table (code text, status text, difficulty difficulty, created_at timestamptz, result text, opponent text)
language sql
stable
security definer
set search_path = public
as $$
  select m.code, m.status, m.difficulty, m.created_at,
    case when m.status <> 'finished' then null when m.winner_id is null then 'draw' when m.winner_id = auth.uid() then 'won' else 'lost' end,
    (select public.public_name(u.id, u.raw_user_meta_data) from auth.users u
      where u.id = case when m.host_id = auth.uid() then m.guest_id else m.host_id end)
  from public.versus_matches m
  where auth.uid() in (m.host_id, m.guest_id)
  order by m.created_at desc
  limit least(greatest(max_rows, 1), 50)
$$;

revoke all on function public.create_versus(text) from public, anon;
revoke all on function public.join_versus(text) from public, anon;
revoke all on function public.leave_versus(text) from public, anon;
revoke all on function public.versus_state(text) from public, anon;
revoke all on function public.my_versus(int) from public, anon;
grant execute on function public.create_versus(text) to authenticated;
grant execute on function public.join_versus(text) to authenticated;
grant execute on function public.leave_versus(text) to authenticated;
grant execute on function public.versus_state(text) to authenticated;
grant execute on function public.my_versus(int) to authenticated;

-- The first accepted submission inside the race window wins
create or replace function public.versus_on_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'accepted' then
    update public.versus_matches m
      set status = 'finished', finished_at = new.created_at, winner_id = new.user_id
      where m.status = 'active'
        and m.problem_id = new.problem_id
        and new.user_id in (m.host_id, m.guest_id)
        and new.created_at >= m.started_at
        and new.created_at <= m.started_at + make_interval(mins => m.duration_min);
  end if;
  return null;
end;
$$;
revoke all on function public.versus_on_submission() from public, anon, authenticated;

create trigger submissions_versus after insert on public.submissions
  for each row execute function public.versus_on_submission();
