-- save_batch(): batches and schedules are saved together, and only by the Super Admin.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values
  ('a3000000-0000-4000-8000-000000000001', 'sa3@test.local'),
  ('a3000000-0000-4000-8000-000000000002', 'cm3.a@test.local');
insert into public.user_roles (user_id, organization_id, role) values
  ('a3000000-0000-4000-8000-000000000001', private.current_organization_id(), 'super_admin'),
  ('a3000000-0000-4000-8000-000000000002', private.current_organization_id(), 'centre_manager');
insert into public.centres (id, code, name) values
  ('c3000000-0000-4000-8000-00000000000a', 'YA', 'Batch Centre A'),
  ('c3000000-0000-4000-8000-00000000000b', 'YB', 'Batch Centre B');
insert into public.staff_centre_assignments (user_id, centre_id)
values ('a3000000-0000-4000-8000-000000000002', 'c3000000-0000-4000-8000-00000000000a');
insert into public.batches (id, centre_id, name) values
  ('b3000000-0000-4000-8000-0000000000a1', 'c3000000-0000-4000-8000-00000000000a', 'Centre A batch'),
  ('b3000000-0000-4000-8000-0000000000b1', 'c3000000-0000-4000-8000-00000000000b', 'Centre B batch');
insert into public.students (id, full_name, date_of_birth) values
  ('53000000-0000-4000-8000-000000000001', 'Enrolled Student', '2012-02-02');
insert into public.enrollments (student_id, centre_id, batch_id) values
  ('53000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-00000000000b', 'b3000000-0000-4000-8000-0000000000b1');

-- As the manager of centre A: batches and class times are the Super Admin's job.
set local role authenticated;
set local request.jwt.claims = '{"sub": "a3000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select throws_ok($$
  select public.save_batch(null, 'c3000000-0000-4000-8000-00000000000a', 'Manager batch',
    null, null, null, null, 'active', '[]'::jsonb)
$$, '42501', 'Only the Super Admin can change batches and class times.',
  'a manager cannot create a batch, even at their own centre');

select throws_ok($$
  select public.save_batch('b3000000-0000-4000-8000-0000000000a1', 'c3000000-0000-4000-8000-00000000000a',
    'Centre A batch', null, null, null, null, 'active', '[{"weekday": 3, "start_time": "07:00", "end_time": "08:00"}]'::jsonb)
$$, '42501', null, 'a manager cannot change class times, even at their own centre');

-- As the Super Admin
set local request.jwt.claims = '{"sub": "a3000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select lives_ok($$
  select public.save_batch(null, 'c3000000-0000-4000-8000-00000000000a', 'Tuesday Thursday Juniors',
    'a3000000-0000-4000-8000-000000000002', '6-12', 'Beginner', 20, 'active',
    '[{"weekday": 2, "start_time": "17:30", "end_time": "18:30"},
      {"weekday": 4, "start_time": "17:30", "end_time": "18:30"}]'::jsonb)
$$, 'the Super Admin creates a batch with its schedule');

select is((select count(*) from public.batch_schedules s join public.batches b on b.id = s.batch_id
           where b.name = 'Tuesday Thursday Juniors'), 2::bigint, 'both schedule rows are saved');

select lives_ok($$
  select public.save_batch((select id from public.batches where name = 'Tuesday Thursday Juniors'),
    'c3000000-0000-4000-8000-00000000000a', 'Tuesday Juniors', null, '6-12', 'Beginner', 20, 'active',
    '[{"weekday": 2, "start_time": "17:00", "end_time": "18:15"}]'::jsonb)
$$, 'the Super Admin edits the batch and replaces its schedule');

select is((select count(*) from public.batch_schedules s join public.batches b on b.id = s.batch_id
           where b.name = 'Tuesday Juniors'), 1::bigint, 'the schedule is replaced, not appended');

select throws_ok($$
  select public.save_batch(null, 'c3000000-0000-4000-8000-00000000000a', 'Backwards',
    null, null, null, null, 'active', '[{"weekday": 1, "start_time": "19:00", "end_time": "18:00"}]'::jsonb)
$$, '23514', null, 'a class cannot end before it starts');

-- A batch with enrolled students can't be moved to another centre.
select throws_ok($$
  select public.save_batch('b3000000-0000-4000-8000-0000000000b1', 'c3000000-0000-4000-8000-00000000000a',
    'Centre B batch', null, null, null, null, 'active', '[]'::jsonb)
$$, '23503', null, 'a batch with enrolled students stays at its centre');

reset role;
reset request.jwt.claims;
select * from finish();
rollback;
