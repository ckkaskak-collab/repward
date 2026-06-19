create table public.app_state_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  schema_version integer not null default 1 check (schema_version > 0),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

alter table public.app_state_snapshots enable row level security;

grant select, insert, update, delete on public.app_state_snapshots to authenticated;

create policy "Users can read own app state snapshot" on public.app_state_snapshots
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own app state snapshot" on public.app_state_snapshots
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own app state snapshot" on public.app_state_snapshots
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own app state snapshot" on public.app_state_snapshots
  for delete to authenticated
  using ((select auth.uid()) = user_id);
