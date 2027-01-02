-- Site admins, and company question lists that admins update from /admin/companies (pasting the latest
-- lists) instead of editing code. The built-in lists in src/lib/study/companies.ts stay as the fallback.

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies: nobody reads or writes this table directly; is_admin() below answers for the caller only.
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.company_lists (
  company    text not null check (company ~ '^[A-Za-z0-9 .&-]{1,40}$'),
  period     text not null check (period in ('30d', '3m', '6m', 'all')),
  slugs      text[] not null check (cardinality(slugs) <= 400),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  primary key (company, period)
);
alter table public.company_lists enable row level security;

-- The lists are public (they make the company pages); only admins change them
create policy "anyone reads company lists" on public.company_lists for select to anon, authenticated using (true);
create policy "admins add company lists" on public.company_lists for insert to authenticated with check (public.is_admin());
create policy "admins update company lists" on public.company_lists for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins remove company lists" on public.company_lists for delete to authenticated using (public.is_admin());
revoke all on public.company_lists from anon, authenticated;
grant select on public.company_lists to anon, authenticated;
grant insert, update, delete on public.company_lists to authenticated;

create or replace function public.company_lists_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
drop trigger if exists company_lists_touch on public.company_lists;
create trigger company_lists_touch before insert or update on public.company_lists
  for each row execute function public.company_lists_touch();
