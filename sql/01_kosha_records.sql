-- Run in your Supabase project SQL Editor. No plaintext passwords or API keys.
-- This schema is intentionally small: a private ledger per authenticated user.
create table if not exists public.kosha_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_id text not null check (length(record_id) between 1 and 100),
  record jsonb not null default '{}'::jsonb check (jsonb_typeof(record) = 'object'),
  revision bigint not null default 0 check (revision >= 0),
  is_deleted boolean not null default false,
  modified_at timestamptz not null default now(),
  primary key (user_id,record_id)
);
create index if not exists kosha_records_owner_updated_idx on public.kosha_records(user_id,modified_at desc);
alter table public.kosha_records enable row level security;
revoke all on public.kosha_records from anon;
grant select, insert, update, delete on public.kosha_records to authenticated;

drop policy if exists "user_select_own_records" on public.kosha_records;
create policy "user_select_own_records" on public.kosha_records for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "user_insert_own_records" on public.kosha_records;
create policy "user_insert_own_records" on public.kosha_records for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "user_update_own_records" on public.kosha_records;
create policy "user_update_own_records" on public.kosha_records for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "user_delete_own_records" on public.kosha_records;
create policy "user_delete_own_records" on public.kosha_records for delete to authenticated
  using ((select auth.uid()) = user_id);
