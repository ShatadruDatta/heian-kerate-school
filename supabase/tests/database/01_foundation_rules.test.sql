-- Sign-up handling, numbering and integrity rules. Run with `npm run db:test` (supabase test db).
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- Fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'super.admin@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'manager.one@test.local'),
  ('a0000000-0000-4000-8000-000000000009', 'nobody@test.local');
insert into public.user_roles (user_id, organization_id, role) values
  ('a0000000-0000-4000-8000-000000000001', private.current_organization_id(), 'super_admin'),
  ('a0000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager');

insert into public.centres (id, code, name) values
  ('c1000000-0000-4000-8000-00000000000a', 'TA', 'Test Centre A'),
  ('c1000000-0000-4000-8000-00000000000b', 'TB', 'Test Centre B');
insert into public.staff_centre_assignments (user_id, centre_id)
values ('a0000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-00000000000a');
insert into public.batches (id, centre_id, name, mentor_id) values
  ('b1000000-0000-4000-8000-0000000000a1', 'c1000000-0000-4000-8000-00000000000a', 'Test Batch A1', 'a0000000-0000-4000-8000-000000000002');

insert into public.guardians (id, full_name, phone) values
  ('91000000-0000-4000-8000-000000000001', 'Test Guardian One', '+919000000101');
insert into public.students (id, full_name, date_of_birth) values
  ('51000000-0000-4000-8000-000000000001', 'Test Student One', '2015-04-01');
insert into public.enrollments (student_id, centre_id, batch_id) values
  ('51000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-00000000000a', 'b1000000-0000-4000-8000-0000000000a1');

-- A family signs in by OTP with the mobile number the school already holds.
insert into auth.users (id, phone) values ('a0000000-0000-4000-8000-000000000004', '919000000101');

-- Sign-up handling ------------------------------------------------------------
select is((select email from public.profiles where id = 'a0000000-0000-4000-8000-000000000001'),
  'super.admin@test.local', 'an email sign-up gets a profile with its email');
select is((select phone from public.profiles where id = 'a0000000-0000-4000-8000-000000000004'),
  '+919000000101', 'a phone sign-up gets a profile with an E.164 phone number');
select is((select array_agg(role::text) from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000004'),
  array['guardian'], 'a phone sign-up is given the guardian role');
select is((select count(*) from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000009'),
  0::bigint, 'an email sign-up gets no role (staff roles come only from an invitation)');
select is((select user_id from public.guardians where id = '91000000-0000-4000-8000-000000000001'),
  'a0000000-0000-4000-8000-000000000004'::uuid, 'the guardian record is linked by matching the mobile number');

-- Student IDs -----------------------------------------------------------------
select is(private.next_student_code(private.current_organization_id(), 2091), 'HKS-2091-00001', 'first student ID of a year');
select is(private.next_student_code(private.current_organization_id(), 2091), 'HKS-2091-00002', 'student IDs increase within a year');
select is(private.next_student_code(private.current_organization_id(), 2092), 'HKS-2092-00001', 'the sequence restarts each year (ASSUMPTION A4)');

-- Integrity rules -------------------------------------------------------------
select throws_ok(
  $$ insert into public.batches (centre_id, name, mentor_id)
     values ('c1000000-0000-4000-8000-00000000000b', 'Wrong mentor', 'a0000000-0000-4000-8000-000000000002') $$,
  '23514', null, 'a mentor must be assigned to the batch''s centre');

select throws_ok(
  $$ insert into public.staff_centre_assignments (user_id, centre_id)
     values ('a0000000-0000-4000-8000-000000000004', 'c1000000-0000-4000-8000-00000000000b') $$,
  '23514', null, 'only Centre Managers can be assigned to a centre');

insert into public.guardians (id, full_name, phone) values
  ('91000000-0000-4000-8000-000000000002', 'Test Guardian Two', '+919000000102'),
  ('91000000-0000-4000-8000-000000000003', 'Test Guardian Three', '+919000000103');
insert into public.student_guardians (student_id, guardian_id, relationship) values
  ('51000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', 'Mother'),
  ('51000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000002', 'Father');
select throws_ok(
  $$ insert into public.student_guardians (student_id, guardian_id, relationship)
     values ('51000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000003', 'Uncle') $$,
  '23514', null, 'a student has at most two guardians (ASSUMPTION A7)');

select throws_ok(
  $$ insert into public.enrollments (student_id, centre_id, batch_id)
     values ('51000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-00000000000a', 'b1000000-0000-4000-8000-0000000000a1') $$,
  '23505', null, 'a student has only one active enrolment');

-- Removing a manager from a centre clears them as mentor of its batches.
delete from public.staff_centre_assignments
where user_id = 'a0000000-0000-4000-8000-000000000002' and centre_id = 'c1000000-0000-4000-8000-00000000000a';
select is((select mentor_id from public.batches where id = 'b1000000-0000-4000-8000-0000000000a1'),
  null::uuid, 'unassigning a manager clears them as batch mentor');

-- Audit log -------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';
update public.centres set name = 'Test Centre A (renamed)' where id = 'c1000000-0000-4000-8000-00000000000a';
reset role;
reset request.jwt.claims;

select is(
  (select actor_id from public.audit_logs
   where entity_type = 'centres' and entity_id = 'c1000000-0000-4000-8000-00000000000a' and action = 'update'
   order by id desc limit 1),
  'a0000000-0000-4000-8000-000000000001'::uuid, 'changes are audited with the person who made them');
select is(
  (select new_data ->> 'name' from public.audit_logs
   where entity_type = 'centres' and entity_id = 'c1000000-0000-4000-8000-00000000000a' and action = 'update'
   order by id desc limit 1),
  'Test Centre A (renamed)', 'the audit record keeps the new values');
select throws_ok($$ delete from public.audit_logs $$, '42501', null, 'audit records cannot be deleted');

select * from finish();
rollback;
