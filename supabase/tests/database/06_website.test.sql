-- website_instructors(): visitors see opted-in instructors by name, and nothing private.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('a6000000-0000-4000-8000-000000000001', 'shown@test.local'),
  ('a6000000-0000-4000-8000-000000000002', 'hidden@test.local');
update public.profiles set full_name = 'Shown Instructor', phone = '+919000099001' where id = 'a6000000-0000-4000-8000-000000000001';
update public.profiles set full_name = 'Hidden Instructor' where id = 'a6000000-0000-4000-8000-000000000002';
insert into public.user_roles (user_id, organization_id, role) values
  ('a6000000-0000-4000-8000-000000000001', private.current_organization_id(), 'centre_manager'),
  ('a6000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager');
insert into public.centres (id, code, name) values ('c6000000-0000-4000-8000-000000000001', 'WEB6', 'Website Centre');
insert into public.staff_centre_assignments (user_id, centre_id) values
  ('a6000000-0000-4000-8000-000000000001', 'c6000000-0000-4000-8000-000000000001');
insert into public.staff_profiles (user_id, title, rank_title, show_on_website) values
  ('a6000000-0000-4000-8000-000000000001', 'Centre Manager', '2nd Dan', true),
  ('a6000000-0000-4000-8000-000000000002', 'Centre Manager', '1st Dan', false);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select ok(
  exists (select 1 from public.website_instructors() where full_name = 'Shown Instructor'),
  'Visitors see an instructor who opted in to the website'
);
select ok(
  not exists (select 1 from public.website_instructors() where full_name = 'Hidden Instructor'),
  'Visitors do not see an instructor who did not opt in'
);
select is(
  (select centres from public.website_instructors() where full_name = 'Shown Instructor'),
  array['Website Centre'],
  'The instructor card lists their active centres'
);
select throws_ok(
  'select email from public.website_instructors()',
  '42703',
  null,
  'The function returns no email column'
);
select throws_ok(
  'select id from public.profiles',
  '42501',
  null,
  'Visitors still cannot read profiles directly'
);

reset request.jwt.claims;
select * from finish();
rollback;
