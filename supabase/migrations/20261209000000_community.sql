-- Beetcode: community discussions
-- A discussion belongs either to a problem (the Discuss tab) or to a forum category (/community).
-- Anyone can read. Signed-in users can post, reply and upvote, and edit or delete only their own posts.
-- Author name and picture are copied from the account when a post is written (never the email),
-- and counters are kept by triggers, so clients can only write title and body.

create table public.discussions (
  id            bigserial primary key,
  problem_id    int references public.problems(id) on delete cascade,
  category      text check (category in ('interview', 'study', 'feedback', 'general')),
  title         text not null check (char_length(btrim(title)) between 3 and 150),
  body          text not null check (char_length(btrim(body)) between 1 and 10000),
  author_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name   text not null default '',
  author_avatar text,
  score         int not null default 0,
  reply_count   int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  last_activity timestamptz not null default now(),
  check ((problem_id is null) <> (category is null))
);
create index on public.discussions(problem_id, last_activity desc);
create index on public.discussions(category, last_activity desc);
create index on public.discussions(last_activity desc);

create table public.discussion_replies (
  id            bigserial primary key,
  discussion_id bigint not null references public.discussions(id) on delete cascade,
  body          text not null check (char_length(btrim(body)) between 1 and 5000),
  author_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name   text not null default '',
  author_avatar text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.discussion_replies(discussion_id, created_at);

create table public.discussion_votes (
  discussion_id bigint not null references public.discussions(id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (discussion_id, user_id)
);

-- ---------- row level security ----------
alter table public.discussions enable row level security;
alter table public.discussion_replies enable row level security;
alter table public.discussion_votes enable row level security;

create policy "read discussions" on public.discussions for select using (true);
create policy "post discussions" on public.discussions for insert to authenticated with check (author_id = auth.uid());
create policy "edit own discussions" on public.discussions for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "delete own discussions" on public.discussions for delete to authenticated using (author_id = auth.uid());

create policy "read replies" on public.discussion_replies for select using (true);
create policy "post replies" on public.discussion_replies for insert to authenticated with check (author_id = auth.uid());
create policy "edit own replies" on public.discussion_replies for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "delete own replies" on public.discussion_replies for delete to authenticated using (author_id = auth.uid());

-- Votes are private: you only see (and change) your own; totals live in discussions.score
create policy "own votes" on public.discussion_votes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Clients may only write the content columns; everything else is set by defaults and triggers
revoke insert, update on public.discussions from anon, authenticated;
grant insert (problem_id, category, title, body) on public.discussions to authenticated;
grant update (title, body) on public.discussions to authenticated;
revoke insert, update on public.discussion_replies from anon, authenticated;
grant insert (discussion_id, body) on public.discussion_replies to authenticated;
grant update (body) on public.discussion_replies to authenticated;
revoke update on public.discussion_votes from anon, authenticated;

-- ---------- triggers ----------
-- Public name and picture from the account: full name, GitHub username, or "Beetcoder" plus a short id
create or replace function public.discussion_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb;
begin
  select raw_user_meta_data into meta from auth.users where id = new.author_id;
  new.author_name := left(coalesce(
    nullif(btrim(meta->>'full_name'), ''),
    nullif(btrim(meta->>'user_name'), ''),
    'Beetcoder ' || left(new.author_id::text, 4)
  ), 60);
  new.author_avatar := coalesce(meta->>'beet_avatar_url', meta->>'avatar_url');
  if new.author_avatar is not null and new.author_avatar not like 'https://%' then
    new.author_avatar := null;
  end if;
  return new;
end;
$$;

create trigger discussions_author before insert on public.discussions
  for each row execute function public.discussion_author();
create trigger replies_author before insert on public.discussion_replies
  for each row execute function public.discussion_author();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger discussions_touch before update of title, body on public.discussions
  for each row execute function public.touch_updated_at();
create trigger replies_touch before update of body on public.discussion_replies
  for each row execute function public.touch_updated_at();

-- Reply count and last activity
create or replace function public.discussion_reply_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.discussions set reply_count = reply_count + 1, last_activity = now() where id = new.discussion_id;
  else
    update public.discussions set reply_count = greatest(reply_count - 1, 0) where id = old.discussion_id;
  end if;
  return null;
end;
$$;

create trigger replies_count after insert or delete on public.discussion_replies
  for each row execute function public.discussion_reply_count();

-- Upvote total
create or replace function public.discussion_score()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.discussions set score = score + 1 where id = new.discussion_id;
  else
    update public.discussions set score = greatest(score - 1, 0) where id = old.discussion_id;
  end if;
  return null;
end;
$$;

create trigger votes_score after insert or delete on public.discussion_votes
  for each row execute function public.discussion_score();

revoke all on function public.discussion_author() from public, anon, authenticated;
revoke all on function public.discussion_reply_count() from public, anon, authenticated;
revoke all on function public.discussion_score() from public, anon, authenticated;
