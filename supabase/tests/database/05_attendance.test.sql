-- save_attendance(): who may mark which register, the correction window, and who may read it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, phone) values
  ('a5000000-0000-4000-8000-000000000001', 'sa5@test.local', null),
  ('a5000000-0000-4000-8000-000000000002', 'cm5.a@test.local', null),
  ('a5000000-0000-4000-8000-000000000003', null, '919500000001'),
  ('a5000000-0000-4000-8000-000000000004', null, '919500000002');
insert into public.user_roles (user_id, organization_id, role) values
  ('a5000000-0000-4000-8000-000000000001', private.current_organization_id(), 'super_admin'),
  ('a5000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager');
insert into public.centres (id, code, name) values
  ('c5000000-0000-4000-8000-00000000000a', 'AA', 'Attendance Centre A'),
  ('c5000000-0000-4000-8000-00000000000b', 'AB', 'Attendance Centre B');
insert into public.staff_centre_assignments (user_id, centre_id)
values ('a5000000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-00000000000a');
insert into public.batches (id, centre_id, name) values
  ('b5000000-0000-4000-8000-0000000000a1', 'c5000000-0000-4000-8000-00000000000a', 'Daily A'),
  ('b5000000-0000-4000-8000-0000000000b1', 'c5000000-0000-4000-8000-00000000000b', 'Daily B');
-- A class every day at 17:00, so any test date has a session.
insert into public.batch_schedules (batch_id, weekday, start_time, end_time)
select b, d, '17:00', '18:00'
from unnest(array['b5000000-0000-4000-8000-0000000000a1', 'b5000000-0000-4000-8000-0000000000b1']::uuid[]) b,
     generate_series(1, 7) d;
insert into public.students (id, full_name, date_of_birth) values
  ('55000000-0000-4000-8000-000000000001', 'Child One', '2015-01-01'),
  ('55000000-0000-4000-8000-000000000002', 'Child Two', '2015-02-02'),
  ('55000000-0000-4000-8000-000000000003', 'Child Elsewhere', '2015-03-03');
insert into public.enrollments (student_id, centre_id, batch_id, start_date) values
  ('55000000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-00000000000a', 'b5000000-0000-4000-8000-0000000000a1', '2026-01-01'),
  ('55000000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-00000000000a', 'b5000000-0000-4000-8000-0000000000a1', '2026-01-01'),
  ('55000000-0000-4000-8000-000000000003', 'c5000000-0000-4000-8000-00000000000b', 'b5000000-0000-4000-8000-0000000000b1', '2026-01-01');
-- Guardians: the phone sign-up trigger linked each auth user to a guardian with the same number.
insert into public.guardians (id, full_name, phone, user_id) values
  ('65000000-0000-4000-8000-000000000001', 'Parent One', '+919500000001', 'a5000000-0000-4000-8000-000000000003'),
  ('65000000-0000-4000-8000-000000000002', 'Parent Two', '+919500000002', 'a5000000-0000-4000-8000-000000000004')
on conflict (organization_id, phone) do update set user_id = excluded.user_id;
insert into public.student_guardians (student_id, guardian_id, relationship) values
  ('55000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', 'Mother'),
  ('55000000-0000-4000-8000-000000000002', '65000000-0000-4000-8000-000000000002', 'Father');

create temporary table t_today as select (now() at time zone 'Asia/Kolkata')::date as d;
grant select on t_today to authenticated;

-- As the manager of centre A
set local role authenticated;
set local request.jwt.claims = '{"sub": "a5000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select lives_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000001", "status": "present"},
      {"student_id": "55000000-0000-4000-8000-000000000002", "status": "absent"}]'::jsonb)
$$, 'a manager saves today''s register at their centre');

select is((select count(*) from public.attendance_records r join public.attendance_sessions s on s.id = r.session_id
           where s.batch_id = 'b5000000-0000-4000-8000-0000000000a1'), 2::bigint, 'both marks are stored');

select lives_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000002", "status": "present"}]'::jsonb)
$$, 'a manager corrects one mark');

select is((select status::text from public.attendance_records where student_id = '55000000-0000-4000-8000-000000000002'),
          'present', 'the correction replaces the earlier mark');

select is((select count(*) from public.attendance_sessions where batch_id = 'b5000000-0000-4000-8000-0000000000a1'),
          1::bigint, 'saving again updates the same session');

select throws_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000b1', (select d from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000003", "status": "present"}]'::jsonb)
$$, '42501', null, 'a manager cannot mark another centre''s register');

select throws_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d - 3 from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000001", "status": "present"}]'::jsonb)
$$, '42501', null, 'a manager cannot change a register after the correction window');

select throws_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d + 1 from t_today), '17:00', '[]'::jsonb)
$$, '22023', null, 'nobody can mark a future date');

select throws_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d from t_today), '06:00', '[]'::jsonb)
$$, '22023', null, 'the session must match the batch''s schedule');

select throws_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000003", "status": "present"}]'::jsonb)
$$, '23514', null, 'a student from another batch cannot be added to the register');

-- As the Super Admin
set local request.jwt.claims = '{"sub": "a5000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select lives_ok($$
  select public.save_attendance('b5000000-0000-4000-8000-0000000000a1', (select d - 3 from t_today), '17:00',
    '[{"student_id": "55000000-0000-4000-8000-000000000001", "status": "absent"}]'::jsonb)
$$, 'the Super Admin can correct an older register');

-- As Parent One: sees their own child's marks only
set local request.jwt.claims = '{"sub": "a5000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select is((select count(*) from public.attendance_records), 2::bigint,
          'a guardian sees their child''s marks (today and three days ago)');
select is((select count(*) from public.attendance_records where student_id = '55000000-0000-4000-8000-000000000002'),
          0::bigint, 'a guardian cannot see another family''s marks');

reset role;
select * from finish();
rollback;
