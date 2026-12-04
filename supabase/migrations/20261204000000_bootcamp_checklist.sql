-- Beetcode: bootcamp pre-work checklist
-- Program content lives in code (src/lib/bootcamp); only each user's ticks are stored here.
-- One row per ticked item; unticking deletes the row.

create table public.program_checklist (
  user_id       uuid not null references auth.users(id) on delete cascade,
  program_slug  text not null,
  item_id       text not null,
  done_at       timestamptz not null default now(),
  primary key (user_id, program_slug, item_id)
);

alter table public.program_checklist enable row level security;

-- Same rule as drafts: the owner has full access to their own rows, nobody else sees them
create policy "own checklist" on public.program_checklist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
