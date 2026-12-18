-- HEIAN Karate School: Phase 1A foundation schema.
--
-- Conventions for every migration in this project:
--   * Every school-owned table has organization_id (single school at launch, tenant-ready schema).
--   * RLS is enabled on every table, and table privileges are granted explicitly
--     (see 20261217100100_access_control.sql). Never rely on default grants.
--   * Money is stored as integer paise (bigint) from Phase 1C onwards.
--   * The school's calendar is Asia/Kolkata; timestamps are timestamptz.
--   * Helper functions that must not be reachable through the Data API live in the `private` schema.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('super_admin', 'centre_manager', 'guardian', 'student', 'accountant');
comment on type public.app_role is
  'centre_manager covers the Instructor / Mentor / Centre Manager titles. accountant is reserved: no accounts at launch.';

create type public.record_status as enum ('active', 'inactive');
create type public.student_status as enum ('applicant', 'pending_approval', 'active', 'suspended', 'inactive', 'rejected');
create type public.enrollment_status as enum ('active', 'ended');

-- ---------------------------------------------------------------------------
-- Generic triggers
-- ---------------------------------------------------------------------------
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Organizations (the school)
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z]{2,10}$'),
  name text not null check (length(trim(name)) > 0),
  timezone text not null default 'Asia/Kolkata',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index organizations_single_default on public.organizations (is_default) where is_default;
comment on column public.organizations.code is 'Prefix used in student IDs, e.g. HKS in HKS-2026-00001.';

insert into public.organizations (code, name, is_default) values ('HKS', 'HEIAN Karate School', true);

-- ---------------------------------------------------------------------------
-- People and roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  full_name text not null default '',
  email text,
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_organization_id_idx on public.profiles (organization_id);
comment on column public.profiles.phone is 'E.164, e.g. +919812345678.';

-- Organization of the signed-in user, falling back to the default school (anonymous visitors,
-- server jobs). Used as a column default, so it is defined right after profiles
-- and before the tables that use it.
create function private.current_organization_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.organization_id from public.profiles p where p.id = auth.uid()),
    (select o.id from public.organizations o where o.is_default)
  )
$$;

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  role public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, organization_id, role)
);
create index user_roles_organization_role_idx on public.user_roles (organization_id, role);

-- ---------------------------------------------------------------------------
-- Training centres, staff and batches
-- ---------------------------------------------------------------------------
create table public.centres (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  code text not null check (code ~ '^[A-Z0-9-]{2,12}$'),
  name text not null check (length(trim(name)) > 0),
  address_line text not null default '',
  city text not null default '',
  pincode text check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text,
  map_url text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);
comment on column public.centres.code is 'The Centre ID shown to staff and parents, e.g. C01.';

create table public.staff_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  title text not null default 'Instructor' check (title in ('Instructor', 'Mentor', 'Centre Manager', 'Super Admin')),
  rank_title text,
  qualifications text,
  bio text,
  photo_path text,
  show_on_website boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.staff_profiles.rank_title is 'Free text until belt ranks are configured (Phase 1D), e.g. 3rd Dan.';

create table public.staff_centre_assignments (
  user_id uuid not null references public.profiles (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  assigned_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, centre_id)
);
create index staff_centre_assignments_centre_idx on public.staff_centre_assignments (centre_id);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  centre_id uuid not null references public.centres (id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  mentor_id uuid references public.profiles (id) on delete set null,
  age_group text,
  skill_level text,
  capacity integer check (capacity is null or capacity > 0),
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (centre_id, name),
  unique (id, centre_id)
);
create index batches_centre_idx on public.batches (centre_id);
create index batches_mentor_idx on public.batches (mentor_id);

create table public.batch_schedules (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete cascade,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time),
  unique (batch_id, weekday, start_time)
);
create index batch_schedules_batch_idx on public.batch_schedules (batch_id);
comment on column public.batch_schedules.weekday is 'ISO weekday: 1 = Monday ... 7 = Sunday.';

-- A batch's mentor must be a Centre Manager assigned to that batch's centre.
create function private.check_batch_mentor() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.mentor_id is not null and not exists (
    select 1 from public.staff_centre_assignments a
    where a.user_id = new.mentor_id and a.centre_id = new.centre_id
  ) then
    raise exception 'The mentor must be assigned to this batch''s centre.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger batches_check_mentor
  before insert or update of mentor_id, centre_id on public.batches
  for each row execute function private.check_batch_mentor();

-- ---------------------------------------------------------------------------
-- Students and guardians (filled by admissions in Phase 1B and by data migration)
-- ---------------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  student_code text check (student_code is null or student_code ~ '^[A-Z]{2,10}-[0-9]{4}-[0-9]{5}$'),
  user_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null check (length(trim(full_name)) > 0),
  date_of_birth date not null check (date_of_birth > date '1900-01-01'),
  gender text check (gender in ('female', 'male', 'other')),
  blood_group text check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown')),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text,
  address_line text,
  city text,
  state text,
  pincode text check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  photo_path text,
  prior_experience text,
  status public.student_status not null default 'applicant',
  admitted_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, student_code)
);
comment on column public.students.student_code is 'HKS-YYYY-NNNNN. Issued on approval; never changes after transfers.';
comment on column public.students.user_id is 'Only for students aged 18+ who sign in with their own mobile number.';

-- Medical details are kept apart so they can be restricted more tightly than the student record.
create table public.student_medical_info (
  student_id uuid primary key references public.students (id) on delete cascade,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  conditions text,
  allergies text,
  emergency_contact_name text not null,
  emergency_contact_phone text not null check (emergency_contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  emergency_contact_relationship text,
  updated_at timestamptz not null default now()
);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  user_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null check (length(trim(full_name)) > 0),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, phone)
);
comment on column public.guardians.user_id is
  'Linked automatically when someone signs in by OTP with this mobile number (see handle_new_auth_user).';

create table public.student_guardians (
  student_id uuid not null references public.students (id) on delete cascade,
  guardian_id uuid not null references public.guardians (id) on delete cascade,
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  relationship text not null check (length(trim(relationship)) > 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (student_id, guardian_id)
);
create index student_guardians_guardian_idx on public.student_guardians (guardian_id);

-- ASSUMPTION A7 (implementation plan): at most two guardians per student.
create function private.limit_guardians_per_student() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.student_guardians sg where sg.student_id = new.student_id) >= 2 then
    raise exception 'A student can have at most two guardians.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger student_guardians_limit
  before insert on public.student_guardians
  for each row execute function private.limit_guardians_per_student();

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  student_id uuid not null references public.students (id) on delete restrict,
  centre_id uuid not null references public.centres (id),
  batch_id uuid not null,
  start_date date not null default (now() at time zone 'Asia/Kolkata')::date,
  end_date date,
  status public.enrollment_status not null default 'active',
  end_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (batch_id, centre_id) references public.batches (id, centre_id),
  check (end_date is null or end_date >= start_date),
  check ((status = 'active') = (end_date is null))
);
create unique index enrollments_one_active_per_student on public.enrollments (student_id) where status = 'active';
create index enrollments_active_centre_idx on public.enrollments (centre_id) where status = 'active';
create index enrollments_batch_idx on public.enrollments (batch_id);
comment on table public.enrollments is
  'Enrolment history. A transfer ends the current row and starts a new one, so history is never lost.';

-- ---------------------------------------------------------------------------
-- Settings and number sequences
-- ---------------------------------------------------------------------------
create table public.settings (
  organization_id uuid not null references public.organizations (id),
  key text not null check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null,
  description text,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (organization_id, key)
);

insert into public.settings (organization_id, key, value, description)
select o.id, s.key, s.value, s.description
from public.organizations o
cross join (values
  ('school.display_name', '"HEIAN Karate School"'::jsonb, 'Name shown on the website, receipts and messages.'),
  ('school.support_phone', 'null'::jsonb, 'Office phone shown under Help in the portal (E.164).'),
  ('school.support_email', 'null'::jsonb, 'Office email shown under Help in the portal.'),
  ('receipt.prefix', '"HKS-RCP"'::jsonb, 'Receipt numbers: <prefix>-<year>-<sequence>. Year basis pending client decision F14.')
) as s(key, value, description)
where o.is_default;

create table public.number_sequences (
  organization_id uuid not null references public.organizations (id),
  scope text not null check (scope in ('student', 'receipt')),
  period integer not null check (period between 2000 and 2999),
  last_value integer not null default 0 check (last_value >= 0),
  primary key (organization_id, scope, period)
);
comment on table public.number_sequences is
  'Gap-free counters. The row stays locked until the calling transaction commits, so a rolled-back caller releases its number.';

create function private.next_sequence_value(p_organization_id uuid, p_scope text, p_period integer)
returns integer language sql volatile security definer set search_path = '' as $$
  insert into public.number_sequences as s (organization_id, scope, period, last_value)
  values (p_organization_id, p_scope, p_period, 1)
  on conflict (organization_id, scope, period) do update set last_value = s.last_value + 1
  returning s.last_value
$$;

-- ASSUMPTION A4: HKS-YYYY-NNNNN, sequence restarting each admission year.
create function private.next_student_code(p_organization_id uuid, p_year integer)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_prefix text;
  v_next integer;
begin
  select o.code into strict v_prefix from public.organizations o where o.id = p_organization_id;
  v_next := private.next_sequence_value(p_organization_id, 'student', p_year);
  if v_next > 99999 then
    raise exception 'Student ID sequence for % is exhausted.', p_year using errcode = '22003';
  end if;
  return v_prefix || '-' || p_year || '-' || lpad(v_next::text, 5, '0');
end $$;

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create trigger organizations_updated_at before update on public.organizations for each row execute function private.set_updated_at();
create trigger profiles_updated_at before update on public.profiles for each row execute function private.set_updated_at();
create trigger centres_updated_at before update on public.centres for each row execute function private.set_updated_at();
create trigger staff_profiles_updated_at before update on public.staff_profiles for each row execute function private.set_updated_at();
create trigger batches_updated_at before update on public.batches for each row execute function private.set_updated_at();
create trigger students_updated_at before update on public.students for each row execute function private.set_updated_at();
create trigger student_medical_info_updated_at before update on public.student_medical_info for each row execute function private.set_updated_at();
create trigger guardians_updated_at before update on public.guardians for each row execute function private.set_updated_at();
create trigger enrollments_updated_at before update on public.enrollments for each row execute function private.set_updated_at();
create trigger settings_updated_at before update on public.settings for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- New sign-ups: create the profile and link families by mobile number
-- ---------------------------------------------------------------------------
create function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_phone text := case when coalesce(new.phone, '') <> '' then '+' || ltrim(new.phone, '+') end;
begin
  v_org := coalesce(
    nullif(new.raw_app_meta_data ->> 'organization_id', '')::uuid,
    (select o.id from public.organizations o where o.is_default)
  );

  insert into public.profiles (id, organization_id, full_name, email, phone)
  values (new.id, v_org, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email, v_phone);

  -- Phone (OTP) sign-ups are families. Staff are created by invitation and get roles from the server.
  if v_phone is not null then
    insert into public.user_roles (user_id, organization_id, role)
    values (new.id, v_org, 'guardian')
    on conflict do nothing;

    -- The client's rule: match the mobile number against the school's records.
    update public.guardians g
    set user_id = new.id
    where g.organization_id = v_org and g.phone = v_phone and g.user_id is null;
  end if;

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create function private.handle_auth_user_contact_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles p
  set email = new.email,
      phone = case when coalesce(new.phone, '') <> '' then '+' || ltrim(new.phone, '+') end
  where p.id = new.id;
  return new;
end $$;

create trigger on_auth_user_contact_changed
  after update of email, phone on auth.users
  for each row
  when (old.email is distinct from new.email or old.phone is distinct from new.phone)
  execute function private.handle_auth_user_contact_change();
