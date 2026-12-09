-- Beetcode: daily message allowance for the AI mock interviewer
-- One row per user per day. Users cannot read or write the table directly (RLS on, no policies);
-- the interview API calls use_ai_message(), which counts the message only if the user is under the limit.

create table public.ai_usage (
  user_id   uuid not null references auth.users(id) on delete cascade,
  day       date not null default current_date,
  messages  int  not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;

-- Returns true and counts one message if the signed-in user is under daily_limit, else false.
create or replace function public.use_ai_message(daily_limit int)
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

  insert into public.ai_usage (user_id, day, messages)
  values (uid, current_date, 1)
  on conflict (user_id, day) do update
    set messages = public.ai_usage.messages + 1
    where public.ai_usage.messages < daily_limit
  returning messages into used;

  return used is not null;
end;
$$;

revoke all on function public.use_ai_message(int) from public, anon;
grant execute on function public.use_ai_message(int) to authenticated;
