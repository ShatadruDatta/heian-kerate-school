-- gallery_items: visitors see the gallery; only the Super Admin adds or removes items, with consent.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('a7000000-0000-4000-8000-000000000001', 'gallery-admin@test.local'),
  ('a7000000-0000-4000-8000-000000000002', 'gallery-manager@test.local');
insert into public.user_roles (user_id, organization_id, role) values
  ('a7000000-0000-4000-8000-000000000001', private.current_organization_id(), 'super_admin'),
  ('a7000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager');
insert into public.gallery_items (id, title, album, media, storage_path, content_type, size_bytes, consent_confirmed, created_by)
values (
  'b7000000-0000-4000-8000-000000000001', 'Kata practice', 'class', 'photo',
  private.current_organization_id() || '/b7000000-0000-4000-8000-0000000000aa.jpg', 'image/jpeg', 1000, true,
  'a7000000-0000-4000-8000-000000000001'
);

select throws_ok(
  $$insert into public.gallery_items (title, album, media, storage_path, content_type, size_bytes, consent_confirmed)
    values ('No consent', 'class', 'photo',
      private.current_organization_id() || '/b7000000-0000-4000-8000-0000000000bb.jpg', 'image/jpeg', 1000, false)$$,
  '23514',
  null,
  'An item cannot be saved without photo consent'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select is((select count(*)::int from public.gallery_items where title = 'Kata practice'), 1, 'Visitors see the gallery');
select throws_ok(
  $$insert into public.gallery_items (title, album, media, storage_path, content_type, size_bytes, consent_confirmed)
    values ('Visitor', 'class', 'photo', '00000000-0000-4000-8000-000000000000/00000000-0000-4000-8000-000000000001.jpg', 'image/jpeg', 1, true)$$,
  '42501',
  null,
  'Visitors cannot add to the gallery'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "a7000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select throws_ok(
  $$insert into public.gallery_items (title, album, media, storage_path, content_type, size_bytes, consent_confirmed, created_by)
    values ('Manager', 'class', 'photo',
      private.current_organization_id() || '/b7000000-0000-4000-8000-0000000000cc.jpg', 'image/jpeg', 1, true,
      'a7000000-0000-4000-8000-000000000002')$$,
  '42501',
  null,
  'A Centre Manager cannot add to the gallery'
);
delete from public.gallery_items where id = 'b7000000-0000-4000-8000-000000000001';
reset role;
select is((select count(*)::int from public.gallery_items where id = 'b7000000-0000-4000-8000-000000000001'), 1,
  'A Centre Manager cannot remove gallery items');

set local role authenticated;
set local request.jwt.claims = '{"sub": "a7000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok(
  $$insert into public.gallery_items (title, album, media, storage_path, content_type, size_bytes, consent_confirmed, created_by)
    values ('Winter grading', 'grading', 'video',
      private.current_organization_id() || '/b7000000-0000-4000-8000-0000000000dd.mp4', 'video/mp4', 5000, true,
      'a7000000-0000-4000-8000-000000000001')$$,
  'The Super Admin adds a video'
);
delete from public.gallery_items where id = 'b7000000-0000-4000-8000-000000000001';
reset role;
select is((select count(*)::int from public.gallery_items where id = 'b7000000-0000-4000-8000-000000000001'), 0,
  'The Super Admin removes a gallery item');

select * from finish();
rollback;
