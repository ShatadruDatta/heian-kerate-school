-- Website gallery: photographs and short videos the Super Admin publishes on /gallery.
-- The files live in the public "gallery" storage bucket. Only the server (secret key) writes there:
-- it hands the browser a one-off signed upload URL, then checks the stored file before adding its row.
-- Every row records that the uploader confirmed photo consent for everyone shown (plan A11).

create type public.gallery_album as enum ('class', 'grading', 'tournament', 'event');
create type public.gallery_media as enum ('photo', 'video');

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  title text not null check (char_length(title) between 2 and 80),
  caption text check (char_length(caption) between 1 and 160),
  album public.gallery_album not null,
  media public.gallery_media not null,
  -- <organization id>/<random id>.<extension>, chosen by the server.
  storage_path text not null unique
    check (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$'),
  content_type text not null
    check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm')),
  size_bytes bigint not null check (size_bytes between 1 and 52428800),
  consent_confirmed boolean not null check (consent_confirmed),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((media = 'photo') = (content_type like 'image/%'))
);

comment on table public.gallery_items is
  'Photos and videos on the public gallery. Files are in the public "gallery" storage bucket.';
comment on column public.gallery_items.consent_confirmed is
  'The uploader confirmed that every student shown has photo consent from their family.';

create index gallery_items_organization_created_idx on public.gallery_items (organization_id, created_at desc);

create trigger gallery_items_audit after insert or update or delete on public.gallery_items
  for each row execute function private.audit_row_change('id');

alter table public.gallery_items enable row level security;

create policy "Anyone reads the school's gallery" on public.gallery_items
  for select to anon, authenticated using (organization_id = (select private.current_organization_id()));
create policy "Super Admin adds gallery items" on public.gallery_items
  for insert to authenticated
  with check (private.is_super_admin_of(organization_id) and created_by = (select auth.uid()));
create policy "Super Admin removes gallery items" on public.gallery_items
  for delete to authenticated using (private.is_super_admin_of(organization_id));

grant select on public.gallery_items to anon, authenticated;
grant insert, delete on public.gallery_items to authenticated;

-- Public bucket: anyone with a file's URL can view it, which is what a website gallery needs.
-- There are no policies on storage.objects for it, so visitors can't list or change files, and only
-- the secret key writes. Storage itself refuses other file types and anything over 50 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery',
  'gallery',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
);
