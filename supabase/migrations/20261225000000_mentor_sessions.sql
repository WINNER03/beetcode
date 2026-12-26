-- In-editor AI mentor: one saved session per user, problem and language (mode, steps, phase, recent
-- conversation), so the lesson picks up where it stopped on another device. Owners only, via RLS.

create table if not exists public.mentor_sessions (
  user_id    uuid not null references auth.users (id) on delete cascade,
  problem_id int not null references public.problems (id) on delete cascade,
  language   text not null check (language in ('python', 'javascript', 'java', 'cpp')),
  state      jsonb not null default '{}'::jsonb check (octet_length(state::text) <= 60000),
  updated_at timestamptz not null default now(),
  primary key (user_id, problem_id, language)
);

alter table public.mentor_sessions enable row level security;

create policy "mentor sessions: owner reads" on public.mentor_sessions
  for select to authenticated using (user_id = auth.uid());
create policy "mentor sessions: owner inserts" on public.mentor_sessions
  for insert to authenticated with check (user_id = auth.uid());
create policy "mentor sessions: owner updates" on public.mentor_sessions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mentor sessions: owner deletes" on public.mentor_sessions
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.mentor_sessions from anon;
grant select, insert, update, delete on public.mentor_sessions to authenticated;

-- The mentor makes many small calls (one per pause), so it has its own daily allowance and does not
-- use up the AI Tutor / Interviewer messages. Same pattern as ai_usage: no direct access, one counter function.
create table if not exists public.mentor_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default current_date,
  calls   int  not null default 0,
  primary key (user_id, day)
);
alter table public.mentor_usage enable row level security;
revoke all on public.mentor_usage from anon, authenticated;

create or replace function public.use_mentor_call(daily_limit int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  used int;
begin
  if uid is null then
    return false;
  end if;
  insert into public.mentor_usage (user_id, day, calls)
  values (uid, current_date, 1)
  on conflict (user_id, day) do update
    set calls = public.mentor_usage.calls + 1
    where public.mentor_usage.calls < daily_limit
  returning calls into used;
  return used is not null;
end;
$$;

revoke all on function public.use_mentor_call(int) from public, anon;
grant execute on function public.use_mentor_call(int) to authenticated;
