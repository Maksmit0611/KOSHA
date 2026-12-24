-- Run after 01_kosha_records.sql. Private, immutable, owner-only receipt images.
begin;

create table if not exists public.kosha_receipts (
  receipt_id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_id text not null check (length(record_id) between 1 and 100),
  file_extension text not null check (file_extension in ('jpg','png')),
  mime_type text not null check (mime_type in ('image/jpeg','image/png')),
  byte_size bigint not null check (byte_size between 1 and 5242880),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  object_path text generated always as (user_id::text || '/' || receipt_id::text || '.' || file_extension) stored,
  created_at timestamptz not null default now(),
  foreign key (user_id,record_id) references public.kosha_records(user_id,record_id) on delete cascade,
  unique (object_path),
  check ((mime_type='image/png' and file_extension='png') or (mime_type='image/jpeg' and file_extension='jpg'))
);
create index if not exists kosha_receipts_record_idx on public.kosha_receipts(user_id,record_id);
alter table public.kosha_receipts enable row level security;
revoke all on public.kosha_receipts from anon,authenticated;
grant select,insert,delete on public.kosha_receipts to authenticated;

drop policy if exists "user_select_own_receipts" on public.kosha_receipts;
create policy "user_select_own_receipts" on public.kosha_receipts for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "user_insert_own_receipts" on public.kosha_receipts;
create policy "user_insert_own_receipts" on public.kosha_receipts for insert to authenticated with check (
  (select auth.uid())=user_id and exists (
    select 1 from public.kosha_records k where k.user_id=public.kosha_receipts.user_id and k.record_id=public.kosha_receipts.record_id and k.is_deleted=false
  )
);
drop policy if exists "user_delete_own_receipts" on public.kosha_receipts;
create policy "user_delete_own_receipts" on public.kosha_receipts for delete to authenticated using ((select auth.uid())=user_id);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('kosha-receipts','kosha-receipts',false,5242880,array['image/jpeg','image/png']::text[])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "receipt_objects_select_own" on storage.objects;
create policy "receipt_objects_select_own" on storage.objects for select to authenticated using (
  bucket_id='kosha-receipts' and owner_id=(select auth.uid())::text and (storage.foldername(name))[1]=(select auth.uid())::text
);
drop policy if exists "receipt_objects_insert_own" on storage.objects;
create policy "receipt_objects_insert_own" on storage.objects for insert to authenticated with check (
  bucket_id='kosha-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text and exists (
    select 1 from public.kosha_receipts r where r.user_id=(select auth.uid()) and r.object_path=storage.objects.name
  )
);
drop policy if exists "receipt_objects_delete_own" on storage.objects;
create policy "receipt_objects_delete_own" on storage.objects for delete to authenticated using (
  bucket_id='kosha-receipts' and owner_id=(select auth.uid())::text and (storage.foldername(name))[1]=(select auth.uid())::text
);

commit;
