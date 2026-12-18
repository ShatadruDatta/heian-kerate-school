-- HEIAN Karate School: access control (row-level security, grants and staff set-up functions).
--
-- Who can see what (SRS §1 and implementation plan §3, §7.3):
--   Super Admin     everything in their school.
--   Centre Manager  their assigned centres, the batches there and the students enrolled there,
--                   including medical details and emergency contacts (ASSUMPTION L3). No finance.
--   Guardian        only their own children (linked through student_guardians).
--   Student (18+)   only their own record.
--   Visitor (anon)  active centres, batches and schedules, public staff profiles, school.* settings.

-- ---------------------------------------------------------------------------
-- Helper functions. SECURITY DEFINER so they can read role tables without recursing into RLS.
-- They live in the private schema, which the Data API does not expose.
-- ---------------------------------------------------------------------------
create function private.has_role(p_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.organization_id = ur.organization_id
    where ur.user_id = auth.uid() and ur.role = p_role and p.is_active
  )
$$;

create function private.is_super_admin_of(p_organization_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.organization_id = ur.organization_id
    where ur.user_id = auth.uid()
      and ur.organization_id = p_organization_id
      and ur.role = 'super_admin'
      and p.is_active
  )
$$;

-- Extension point for the future Accountant role (SRS §1). Only the Super Admin manages finance at launch.
create function private.can_manage_finance(p_organization_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_super_admin_of(p_organization_id)
$$;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('super_admin') or private.has_role('centre_manager')
$$;

-- Is the given user a member of staff? Lets staff see each other's names (e.g. batch mentors).
create function private.is_staff_user(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = p_user_id and ur.role in ('super_admin', 'centre_manager')
  )
$$;

create function private.managed_centre_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select a.centre_id
  from public.staff_centre_assignments a
  where a.user_id = auth.uid() and private.has_role('centre_manager')
$$;

create function private.manages_centre(p_centre_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_centre_id in (select private.managed_centre_ids())
$$;

create function private.manages_student(p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.enrollments e
    where e.student_id = p_student_id
      and e.status = 'active'
      and e.centre_id in (select private.managed_centre_ids())
  )
$$;

create function private.is_guardian_of(p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = p_student_id and g.user_id = auth.uid()
  )
$$;

create function private.is_self_student(p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students s where s.id = p_student_id and s.user_id = auth.uid())
$$;

create function private.can_view_student(p_student_id uuid, p_organization_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_super_admin_of(p_organization_id)
      or private.manages_student(p_student_id)
      or private.is_guardian_of(p_student_id)
      or private.is_self_student(p_student_id)
$$;

create function private.batch_centre_id(p_batch_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select b.centre_id from public.batches b where b.id = p_batch_id
$$;

-- ---------------------------------------------------------------------------
-- Integrity rules that depend on roles
-- ---------------------------------------------------------------------------
-- Only Centre Managers can be assigned to centres.
create function private.check_assignment_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id = new.user_id
      and ur.organization_id = new.organization_id
      and ur.role = 'centre_manager'
  ) then
    raise exception 'Only Centre Managers can be assigned to a centre.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger staff_centre_assignments_check_role
  before insert or update on public.staff_centre_assignments
  for each row execute function private.check_assignment_role();

-- When a manager leaves a centre, they stop mentoring its batches.
create function private.clear_mentor_on_unassign() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.batches b
  set mentor_id = null
  where b.mentor_id = old.user_id and b.centre_id = old.centre_id;
  return old;
end $$;

create trigger staff_centre_assignments_clear_mentor
  after delete on public.staff_centre_assignments
  for each row execute function private.clear_mentor_on_unassign();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.centres enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.staff_centre_assignments enable row level security;
alter table public.batches enable row level security;
alter table public.batch_schedules enable row level security;
alter table public.students enable row level security;
alter table public.student_medical_info enable row level security;
alter table public.guardians enable row level security;
alter table public.student_guardians enable row level security;
alter table public.enrollments enable row level security;
alter table public.settings enable row level security;
alter table public.number_sequences enable row level security;

-- organizations
create policy "Anyone can read the school record" on public.organizations
  for select to anon, authenticated using (true);
create policy "Super Admin updates the school record" on public.organizations
  for update to authenticated
  using (private.is_super_admin_of(id)) with check (private.is_super_admin_of(id));

-- profiles
create policy "Read own profile; staff read staff; Super Admin reads all" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or private.is_super_admin_of(organization_id)
    or ((select private.is_staff()) and private.is_staff_user(id))
  );
create policy "Users update their own name; Super Admin updates any" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.is_super_admin_of(organization_id))
  with check (id = (select auth.uid()) or private.is_super_admin_of(organization_id));

-- user_roles: read-only to clients. Roles change only through set-up functions or the server.
create policy "Users read their own roles; Super Admin reads all" on public.user_roles
  for select to authenticated using (
    user_id = (select auth.uid()) or private.is_super_admin_of(organization_id)
  );

-- centres
create policy "Visitors read active centres" on public.centres
  for select to anon using (status = 'active');
create policy "Read active centres, managed centres, or all as Super Admin" on public.centres
  for select to authenticated using (
    status = 'active' or private.is_super_admin_of(organization_id) or private.manages_centre(id)
  );
create policy "Super Admin creates centres" on public.centres
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates centres" on public.centres
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- staff_profiles
create policy "Visitors read public instructor profiles" on public.staff_profiles
  for select to anon using (show_on_website);
create policy "Signed-in users read public profiles; staff read all staff" on public.staff_profiles
  for select to authenticated using (
    show_on_website
    or user_id = (select auth.uid())
    or ((select private.is_staff()) and organization_id = (select private.current_organization_id()))
  );
create policy "Super Admin creates staff profiles" on public.staff_profiles
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates staff profiles" on public.staff_profiles
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- staff_centre_assignments
create policy "Staff read assignments for their centres; Super Admin reads all" on public.staff_centre_assignments
  for select to authenticated using (
    user_id = (select auth.uid())
    or private.is_super_admin_of(organization_id)
    or private.manages_centre(centre_id)
  );
create policy "Super Admin assigns managers" on public.staff_centre_assignments
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin unassigns managers" on public.staff_centre_assignments
  for delete to authenticated using (private.is_super_admin_of(organization_id));

-- batches
create policy "Visitors read active batches at active centres" on public.batches
  for select to anon using (
    status = 'active' and exists (select 1 from public.centres c where c.id = batches.centre_id)
  );
create policy "Read active batches, managed batches, or all as Super Admin" on public.batches
  for select to authenticated using (
    status = 'active' or private.is_super_admin_of(organization_id) or private.manages_centre(centre_id)
  );
create policy "Super Admin or the centre's manager creates batches" on public.batches
  for insert to authenticated with check (
    private.is_super_admin_of(organization_id) or private.manages_centre(centre_id)
  );
create policy "Super Admin or the centre's manager updates batches" on public.batches
  for update to authenticated
  using (private.is_super_admin_of(organization_id) or private.manages_centre(centre_id))
  with check (private.is_super_admin_of(organization_id) or private.manages_centre(centre_id));

-- batch_schedules (visibility follows the batch)
create policy "Schedules are visible when their batch is" on public.batch_schedules
  for select to anon, authenticated using (
    exists (select 1 from public.batches b where b.id = batch_schedules.batch_id)
  );
create policy "Super Admin or the centre's manager adds schedules" on public.batch_schedules
  for insert to authenticated with check (
    private.is_super_admin_of(organization_id) or private.manages_centre(private.batch_centre_id(batch_id))
  );
create policy "Super Admin or the centre's manager edits schedules" on public.batch_schedules
  for update to authenticated
  using (private.is_super_admin_of(organization_id) or private.manages_centre(private.batch_centre_id(batch_id)))
  with check (private.is_super_admin_of(organization_id) or private.manages_centre(private.batch_centre_id(batch_id)));
create policy "Super Admin or the centre's manager removes schedules" on public.batch_schedules
  for delete to authenticated using (
    private.is_super_admin_of(organization_id) or private.manages_centre(private.batch_centre_id(batch_id))
  );

-- students
create policy "Students visible to Super Admin, manager, guardians, self" on public.students
  for select to authenticated using (private.can_view_student(id, organization_id));
create policy "Super Admin creates students" on public.students
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates students" on public.students
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- student_medical_info
create policy "Medical details follow student visibility" on public.student_medical_info
  for select to authenticated using (private.can_view_student(student_id, organization_id));
create policy "Super Admin or a guardian records medical details" on public.student_medical_info
  for insert to authenticated with check (
    private.is_super_admin_of(organization_id) or private.is_guardian_of(student_id)
  );
create policy "Super Admin or a guardian updates medical details" on public.student_medical_info
  for update to authenticated
  using (private.is_super_admin_of(organization_id) or private.is_guardian_of(student_id))
  with check (private.is_super_admin_of(organization_id) or private.is_guardian_of(student_id));

-- guardians
create policy "Read self, managed students' guardians, or all as Super Admin" on public.guardians
  for select to authenticated using (
    user_id = (select auth.uid())
    or private.is_super_admin_of(organization_id)
    or exists (
      select 1 from public.student_guardians sg
      where sg.guardian_id = guardians.id and private.manages_student(sg.student_id)
    )
  );
create policy "Super Admin creates guardians" on public.guardians
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates guardians" on public.guardians
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- student_guardians
create policy "Guardian links follow student visibility" on public.student_guardians
  for select to authenticated using (private.can_view_student(student_id, organization_id));
create policy "Super Admin links guardians" on public.student_guardians
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin unlinks guardians" on public.student_guardians
  for delete to authenticated using (private.is_super_admin_of(organization_id));

-- enrollments
create policy "Enrolments follow student visibility and centre management" on public.enrollments
  for select to authenticated using (
    private.can_view_student(student_id, organization_id) or private.manages_centre(centre_id)
  );
create policy "Super Admin creates enrolments" on public.enrollments
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates enrolments" on public.enrollments
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- settings (never store secrets here: secrets belong in environment variables)
create policy "Visitors read public school settings" on public.settings
  for select to anon using (key like 'school.%');
create policy "Signed-in users read their school's settings" on public.settings
  for select to authenticated using (organization_id = (select private.current_organization_id()));
create policy "Super Admin creates settings" on public.settings
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates settings" on public.settings
  for update to authenticated
  using (private.is_super_admin_of(organization_id)) with check (private.is_super_admin_of(organization_id));

-- number_sequences: no policies. Only SECURITY DEFINER functions touch it.

-- ---------------------------------------------------------------------------
-- Staff set-up functions (called with the Super Admin's own session, so audit triggers record them)
-- ---------------------------------------------------------------------------
create function public.setup_centre_manager(
  p_user_id uuid,
  p_full_name text,
  p_title text,
  p_centre_ids uuid[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.current_organization_id();
begin
  if not private.is_super_admin_of(v_org) then
    raise exception 'Only the Super Admin can set up staff.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_user_id and p.organization_id = v_org) then
    raise exception 'Unknown user.' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.user_roles ur where ur.user_id = p_user_id and ur.role in ('guardian', 'student')) then
    raise exception 'This account belongs to a family. Use a separate email for staff access.' using errcode = '23514';
  end if;

  update public.profiles set full_name = trim(p_full_name) where id = p_user_id;

  insert into public.user_roles (user_id, organization_id, role, granted_by)
  values (p_user_id, v_org, 'centre_manager', auth.uid())
  on conflict do nothing;

  insert into public.staff_profiles (user_id, organization_id, title)
  values (p_user_id, v_org, p_title)
  on conflict (user_id) do update set title = excluded.title;

  perform public.set_manager_centres(p_user_id, p_centre_ids);
end $$;

-- Replaces a Centre Manager's centre assignments in one transaction.
create function public.set_manager_centres(p_user_id uuid, p_centre_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.current_organization_id();
begin
  if not private.is_super_admin_of(v_org) then
    raise exception 'Only the Super Admin can assign centres.' using errcode = '42501';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_centre_ids, '{}')) as c(id)
    where not exists (select 1 from public.centres ce where ce.id = c.id and ce.organization_id = v_org)
  ) then
    raise exception 'Unknown centre.' using errcode = 'P0002';
  end if;

  delete from public.staff_centre_assignments a
  where a.user_id = p_user_id and not (a.centre_id = any (coalesce(p_centre_ids, '{}')));

  insert into public.staff_centre_assignments (user_id, centre_id, organization_id, assigned_by)
  select p_user_id, c.id, v_org, auth.uid()
  from unnest(coalesce(p_centre_ids, '{}')) as c(id)
  on conflict do nothing;
end $$;

-- ---------------------------------------------------------------------------
-- Privileges. Start from nothing and grant exactly what the policies above expect.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.organizations, public.centres, public.batches, public.batch_schedules,
  public.staff_profiles, public.settings to anon;

grant select on public.organizations, public.profiles, public.user_roles, public.centres,
  public.staff_profiles, public.staff_centre_assignments, public.batches, public.batch_schedules,
  public.students, public.student_medical_info, public.guardians, public.student_guardians,
  public.enrollments, public.settings to authenticated;

grant update (name, timezone) on public.organizations to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert, update on public.centres to authenticated;
grant insert, update on public.staff_profiles to authenticated;
grant insert, delete on public.staff_centre_assignments to authenticated;
grant insert, update on public.batches to authenticated;
grant insert, update, delete on public.batch_schedules to authenticated;
grant insert, update on public.students, public.student_medical_info, public.guardians, public.enrollments to authenticated;
grant insert, delete on public.student_guardians to authenticated;
grant insert, update on public.settings to authenticated;
revoke all on public.number_sequences from anon, authenticated, service_role;

-- Functions: Postgres grants EXECUTE to PUBLIC by default, so revoke first.
revoke execute on all functions in schema private from public;
grant usage on schema private to anon, authenticated, service_role, supabase_auth_admin;
grant execute on function
  private.current_organization_id(),
  private.has_role(public.app_role),
  private.is_super_admin_of(uuid),
  private.can_manage_finance(uuid),
  private.is_staff(),
  private.is_staff_user(uuid),
  private.managed_centre_ids(),
  private.manages_centre(uuid),
  private.manages_student(uuid),
  private.is_guardian_of(uuid),
  private.is_self_student(uuid),
  private.can_view_student(uuid, uuid),
  private.batch_centre_id(uuid)
to anon, authenticated, service_role;

revoke execute on function public.setup_centre_manager(uuid, text, text, uuid[]) from public, anon;
revoke execute on function public.set_manager_centres(uuid, uuid[]) from public, anon;
grant execute on function public.setup_centre_manager(uuid, text, text, uuid[]) to authenticated;
grant execute on function public.set_manager_centres(uuid, uuid[]) to authenticated;
