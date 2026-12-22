-- Who can see and change what. These are launch acceptance criteria (implementation plan §9):
-- a Centre Manager can't read another centre's students; a guardian can't read another family's child.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- Fixtures ------------------------------------------------------------------
-- Users: Super Admin (01), manager of centre A (02), manager of centre B (03),
-- guardian of student 1 (04), guardian of student 2 (05), a new staff invitee (06).
insert into auth.users (id, email) values
  ('a2000000-0000-4000-8000-000000000001', 'sa@test.local'),
  ('a2000000-0000-4000-8000-000000000002', 'cm.a@test.local'),
  ('a2000000-0000-4000-8000-000000000003', 'cm.b@test.local'),
  ('a2000000-0000-4000-8000-000000000006', 'invitee@test.local');
insert into public.user_roles (user_id, organization_id, role) values
  ('a2000000-0000-4000-8000-000000000001', private.current_organization_id(), 'super_admin'),
  ('a2000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager'),
  ('a2000000-0000-4000-8000-000000000003', private.current_organization_id(), 'centre_manager');

insert into public.centres (id, code, name, status) values
  ('c2000000-0000-4000-8000-00000000000a', 'XA', 'Access Centre A', 'active'),
  ('c2000000-0000-4000-8000-00000000000b', 'XB', 'Access Centre B', 'active'),
  ('c2000000-0000-4000-8000-00000000000c', 'XC', 'Access Centre C (closed)', 'inactive');
insert into public.staff_centre_assignments (user_id, centre_id) values
  ('a2000000-0000-4000-8000-000000000002', 'c2000000-0000-4000-8000-00000000000a'),
  ('a2000000-0000-4000-8000-000000000003', 'c2000000-0000-4000-8000-00000000000b');
insert into public.batches (id, centre_id, name, mentor_id) values
  ('b2000000-0000-4000-8000-0000000000a1', 'c2000000-0000-4000-8000-00000000000a', 'Access A1', 'a2000000-0000-4000-8000-000000000002'),
  ('b2000000-0000-4000-8000-0000000000b1', 'c2000000-0000-4000-8000-00000000000b', 'Access B1', 'a2000000-0000-4000-8000-000000000003');

insert into public.students (id, full_name, date_of_birth, status) values
  ('52000000-0000-4000-8000-000000000001', 'Access Student One', '2014-01-10', 'active'),
  ('52000000-0000-4000-8000-000000000002', 'Access Student Two', '2013-06-20', 'active');
insert into public.student_medical_info (student_id, allergies, emergency_contact_name, emergency_contact_phone) values
  ('52000000-0000-4000-8000-000000000001', 'Peanuts', 'Parent One', '+919000000201'),
  ('52000000-0000-4000-8000-000000000002', 'None', 'Parent Two', '+919000000202');
insert into public.enrollments (student_id, centre_id, batch_id) values
  ('52000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-00000000000a', 'b2000000-0000-4000-8000-0000000000a1'),
  ('52000000-0000-4000-8000-000000000002', 'c2000000-0000-4000-8000-00000000000b', 'b2000000-0000-4000-8000-0000000000b1');
insert into public.guardians (id, full_name, phone) values
  ('92000000-0000-4000-8000-000000000001', 'Parent One', '+919000000201'),
  ('92000000-0000-4000-8000-000000000002', 'Parent Two', '+919000000202');
insert into public.student_guardians (student_id, guardian_id, relationship) values
  ('52000000-0000-4000-8000-000000000001', '92000000-0000-4000-8000-000000000001', 'Mother'),
  ('52000000-0000-4000-8000-000000000002', '92000000-0000-4000-8000-000000000002', 'Father');
-- Parents sign in by OTP and are linked by mobile number.
insert into auth.users (id, phone) values
  ('a2000000-0000-4000-8000-000000000004', '919000000201'),
  ('a2000000-0000-4000-8000-000000000005', '919000000202');

-- Visitor (not signed in) -----------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select is((select count(*) from public.centres where code in ('XA', 'XB', 'XC')), 2::bigint,
  'visitor sees active centres only');
select throws_ok($$ select * from public.students $$, '42501', null, 'visitor cannot read students at all');
select throws_ok($$ select * from public.profiles $$, '42501', null, 'visitor cannot read profiles');

-- Centre Manager of centre A ------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a2000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select is((select array_agg(full_name order by full_name) from public.students
           where id in ('52000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000002')),
  array['Access Student One'], 'manager sees only students enrolled at their centre');
select is((select count(*) from public.student_medical_info where student_id = '52000000-0000-4000-8000-000000000001'),
  1::bigint, 'manager sees medical details of their own students (ASSUMPTION L3)');
select is((select count(*) from public.student_medical_info where student_id = '52000000-0000-4000-8000-000000000002'),
  0::bigint, 'manager cannot see medical details at another centre');
select is((select count(*) from public.guardians where id = '92000000-0000-4000-8000-000000000002'),
  0::bigint, 'manager cannot see guardians at another centre');
select is((select count(*) from public.guardians where id = '92000000-0000-4000-8000-000000000001'),
  1::bigint, 'manager sees guardians of their own students');
select is((select count(*) from public.centres where code in ('XA', 'XB', 'XC')), 2::bigint,
  'manager does not see an inactive centre they don''t manage');
select throws_ok(
  $$ insert into public.centres (code, name) values ('XD', 'Sneaky Centre') $$,
  '42501', null, 'manager cannot create centres');
select throws_ok(
  $$ insert into public.batches (centre_id, name) values ('c2000000-0000-4000-8000-00000000000a', 'Access A2') $$,
  '42501', null, 'manager cannot create a batch, even at their own centre');
select throws_ok(
  $$ insert into public.batches (centre_id, name) values ('c2000000-0000-4000-8000-00000000000b', 'Access B2') $$,
  '42501', null, 'manager cannot create a batch at another centre');
select lives_ok(
  $$ update public.batches set name = 'Hijacked' where id in ('b2000000-0000-4000-8000-0000000000a1', 'b2000000-0000-4000-8000-0000000000b1') $$,
  'a manager''s update on a batch runs but matches no rows, even at their own centre');
select is((select count(*) from public.audit_logs), 0::bigint, 'manager cannot read the audit log');
select throws_ok(
  $$ select public.setup_centre_manager('a2000000-0000-4000-8000-000000000006', 'X', 'Instructor', array['c2000000-0000-4000-8000-00000000000b']::uuid[]) $$,
  '42501', null, 'manager cannot set up staff');
select throws_ok($$ select * from public.claim_notifications(array['email']::public.notification_channel[], 1, 60) $$, '42501', null,
  'signed-in users cannot run the notification dispatcher');
select throws_ok($$ select * from public.number_sequences $$, '42501', null, 'number sequences are not readable');

reset role;
reset request.jwt.claims;
select is((select string_agg(name, ', ' order by name) from public.batches where id in ('b2000000-0000-4000-8000-0000000000a1', 'b2000000-0000-4000-8000-0000000000b1')),
  'Access A1, Access B1', 'both batches are unchanged: only the Super Admin edits batches');

-- Guardian of student 1 -----------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a2000000-0000-4000-8000-000000000004", "role": "authenticated"}';

select is((select array_agg(full_name) from public.students
           where id in ('52000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000002')),
  array['Access Student One'], 'guardian sees only their own child');
select is((select count(*) from public.enrollments where student_id = '52000000-0000-4000-8000-000000000002'),
  0::bigint, 'guardian cannot see another child''s enrolment');
select is((select count(*) from public.profiles
           where id in ('a2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000005')),
  0::bigint, 'guardian cannot read other people''s profiles');
select is((select count(*) from public.user_roles), 1::bigint, 'guardian sees only their own role');
select lives_ok(
  $$ update public.students set full_name = 'Renamed by parent' where id = '52000000-0000-4000-8000-000000000001' $$,
  'a guardian''s update on the student record runs but matches no rows');

reset role;
reset request.jwt.claims;
select is((select full_name from public.students where id = '52000000-0000-4000-8000-000000000001'), 'Access Student One',
  'guardians cannot change the student record');

-- Super Admin ---------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a2000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is((select count(*) from public.students
           where id in ('52000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000002')),
  2::bigint, 'Super Admin sees students at every centre');
select lives_ok($$ insert into public.centres (code, name) values ('XE', 'Access Centre E') $$, 'Super Admin creates a centre');
select lives_ok(
  $$ select public.setup_centre_manager('a2000000-0000-4000-8000-000000000006', 'New Instructor', 'Mentor',
       array['c2000000-0000-4000-8000-00000000000a', 'c2000000-0000-4000-8000-00000000000b']::uuid[]) $$,
  'Super Admin sets up a new Centre Manager');
select is((select count(*) from public.staff_centre_assignments where user_id = 'a2000000-0000-4000-8000-000000000006'),
  2::bigint, 'the new manager is assigned to both centres');
select lives_ok(
  $$ select public.set_manager_centres('a2000000-0000-4000-8000-000000000006', array['c2000000-0000-4000-8000-00000000000b']::uuid[]) $$,
  'Super Admin changes a manager''s centres');
select is((select array_agg(centre_id) from public.staff_centre_assignments where user_id = 'a2000000-0000-4000-8000-000000000006'),
  array['c2000000-0000-4000-8000-00000000000b'::uuid], 'the assignment list is replaced');

-- A deactivated Super Admin loses access immediately, even with a valid session.
reset role;
update public.profiles set is_active = false where id = 'a2000000-0000-4000-8000-000000000001';
set local role authenticated;
select is((select count(*) from public.students
           where id in ('52000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000002')),
  0::bigint, 'a deactivated account sees nothing');

reset role;
reset request.jwt.claims;
select * from finish();
rollback;
