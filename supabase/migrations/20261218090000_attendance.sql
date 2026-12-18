-- Attendance (Phase 1D, brought forward for the mobile register).
-- A session is one class of one batch on one date, generated from the batch's weekly schedule.
-- Records are written only through public.save_attendance(), which enforces who may mark which
-- session and the correction window (ASSUMPTION O3).

create type public.attendance_status as enum ('present', 'absent');

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  batch_id uuid not null,
  centre_id uuid not null,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  saved_by uuid references public.profiles (id) on delete set null,
  saved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (batch_id, centre_id) references public.batches (id, centre_id),
  check (end_time > start_time),
  unique (batch_id, session_date, start_time)
);
create index attendance_sessions_centre_date_idx on public.attendance_sessions (centre_id, session_date desc);
comment on table public.attendance_sessions is
  'One class of a batch on a date. The centre is copied from the batch so history survives transfers.';

create table public.attendance_records (
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete restrict,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  status public.attendance_status not null,
  marked_by uuid references public.profiles (id) on delete set null,
  marked_at timestamptz not null default now(),
  primary key (session_id, student_id)
);
create index attendance_records_student_idx on public.attendance_records (student_id);

create trigger attendance_sessions_updated_at before update on public.attendance_sessions
  for each row execute function private.set_updated_at();
create trigger attendance_sessions_audit after insert or update or delete on public.attendance_sessions
  for each row execute function private.audit_row_change('id');
create trigger attendance_records_audit after insert or update or delete on public.attendance_records
  for each row execute function private.audit_row_change('session_id', 'student_id');

-- ---------------------------------------------------------------------------
-- Row-level security: reads only. Writes go through save_attendance().
-- ---------------------------------------------------------------------------
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

-- Helpers bypass RLS on the other table, so the two policies don't recurse into each other.
create function private.session_centre_id(p_session_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.centre_id from public.attendance_sessions s where s.id = p_session_id
$$;

create function private.family_has_record_in(p_session_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.attendance_records r
    where r.session_id = p_session_id
      and (private.is_guardian_of(r.student_id) or private.is_self_student(r.student_id))
  )
$$;

revoke execute on function private.session_centre_id(uuid), private.family_has_record_in(uuid) from public;
grant execute on function private.session_centre_id(uuid), private.family_has_record_in(uuid) to authenticated;

create policy "Sessions visible to admin, centre manager or family" on public.attendance_sessions
  for select to authenticated using (
    private.is_super_admin_of(organization_id)
    or private.manages_centre(centre_id)
    or private.family_has_record_in(id)
  );

create policy "Records visible to admin, centre manager or family" on public.attendance_records
  for select to authenticated using (
    private.is_super_admin_of(organization_id)
    or private.is_guardian_of(student_id)
    or private.is_self_student(student_id)
    or private.manages_centre(private.session_centre_id(session_id))
  );

revoke all on public.attendance_sessions, public.attendance_records from anon, authenticated;
grant select on public.attendance_sessions, public.attendance_records to authenticated;

-- ---------------------------------------------------------------------------
-- save_attendance: create or update one session's register in a single transaction.
-- p_records: [{"student_id": "...", "status": "present" | "absent"}, ...]
-- ---------------------------------------------------------------------------
create function public.save_attendance(
  p_batch_id uuid,
  p_session_date date,
  p_start_time time,
  p_records jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_batch public.batches%rowtype;
  v_end time;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_is_admin boolean;
  v_session_id uuid;
  v_bad_student uuid;
begin
  select * into v_batch from public.batches b where b.id = p_batch_id;
  if not found then
    raise exception 'Batch not found.' using errcode = 'P0002';
  end if;

  v_is_admin := private.is_super_admin_of(v_batch.organization_id);
  if not (v_is_admin or private.manages_centre(v_batch.centre_id)) then
    raise exception 'You can only mark attendance for batches at your own centres.' using errcode = '42501';
  end if;

  if p_session_date > v_today then
    raise exception 'Attendance can''t be marked for a future date.' using errcode = '22023';
  end if;
  -- ASSUMPTION O3: managers can correct a register until the end of the next day (IST).
  if not v_is_admin and p_session_date < v_today - 1 then
    raise exception 'This register is closed. Ask the Super Admin to correct it.' using errcode = '42501';
  end if;

  select s.end_time into v_end
  from public.batch_schedules s
  where s.batch_id = p_batch_id
    and s.weekday = extract(isodow from p_session_date)
    and s.start_time = p_start_time;
  if v_end is null then
    raise exception 'This batch has no class at that day and time.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_records) <> 'array' then
    raise exception 'Records must be a list.' using errcode = '22023';
  end if;

  -- Every student must be enrolled in this batch on that date.
  select (r ->> 'student_id')::uuid into v_bad_student
  from jsonb_array_elements(p_records) r
  where not exists (
    select 1 from public.enrollments e
    where e.student_id = (r ->> 'student_id')::uuid
      and e.batch_id = p_batch_id
      and e.start_date <= p_session_date
      and (e.end_date is null or e.end_date >= p_session_date)
  )
  limit 1;
  if v_bad_student is not null then
    raise exception 'A student on this register isn''t enrolled in the batch on that date.' using errcode = '23514';
  end if;

  insert into public.attendance_sessions
    (organization_id, batch_id, centre_id, session_date, start_time, end_time, saved_by, saved_at)
  values
    (v_batch.organization_id, p_batch_id, v_batch.centre_id, p_session_date, p_start_time, v_end, auth.uid(), now())
  on conflict (batch_id, session_date, start_time)
    do update set saved_by = excluded.saved_by, saved_at = excluded.saved_at
  returning id into v_session_id;

  insert into public.attendance_records (session_id, student_id, organization_id, status, marked_by, marked_at)
  select v_session_id, (r ->> 'student_id')::uuid, v_batch.organization_id,
         (r ->> 'status')::public.attendance_status, auth.uid(), now()
  from jsonb_array_elements(p_records) r
  on conflict (session_id, student_id) do update
    set status = excluded.status, marked_by = excluded.marked_by, marked_at = excluded.marked_at
    where public.attendance_records.status is distinct from excluded.status;

  return v_session_id;
end $$;

revoke execute on function public.save_attendance(uuid, date, time, jsonb) from public, anon;
grant execute on function public.save_attendance(uuid, date, time, jsonb) to authenticated;
