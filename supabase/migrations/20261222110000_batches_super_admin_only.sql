-- Batches and their weekly class times are now set only by the Super Admin, from the Admin portal.
-- Centre Managers still see their centres' batches and schedules (read policies are unchanged); they
-- no longer create batches or edit class times (client decision, 22 Dec 2026).

drop policy "Super Admin or the centre's manager creates batches" on public.batches;
drop policy "Super Admin or the centre's manager updates batches" on public.batches;
drop policy "Super Admin or the centre's manager adds schedules" on public.batch_schedules;
drop policy "Super Admin or the centre's manager edits schedules" on public.batch_schedules;
drop policy "Super Admin or the centre's manager removes schedules" on public.batch_schedules;

create policy "Super Admin creates batches" on public.batches
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin updates batches" on public.batches
  for update to authenticated
  using (private.is_super_admin_of(organization_id))
  with check (private.is_super_admin_of(organization_id));

create policy "Super Admin adds schedules" on public.batch_schedules
  for insert to authenticated with check (private.is_super_admin_of(organization_id));
create policy "Super Admin edits schedules" on public.batch_schedules
  for update to authenticated
  using (private.is_super_admin_of(organization_id))
  with check (private.is_super_admin_of(organization_id));
create policy "Super Admin removes schedules" on public.batch_schedules
  for delete to authenticated using (private.is_super_admin_of(organization_id));

-- Same function, with a plain answer for anyone else instead of a row-level security error.
create or replace function public.save_batch(
  p_batch_id uuid,
  p_centre_id uuid,
  p_name text,
  p_mentor_id uuid,
  p_age_group text,
  p_skill_level text,
  p_capacity integer,
  p_status public.record_status,
  p_schedules jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  if not private.is_super_admin_of(private.current_organization_id()) then
    raise exception 'Only the Super Admin can change batches and class times.' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_schedules, '[]'::jsonb)) <> 'array' then
    raise exception 'Schedules must be a list.' using errcode = '22023';
  end if;

  if p_batch_id is null then
    insert into public.batches (centre_id, name, mentor_id, age_group, skill_level, capacity, status)
    values (p_centre_id, trim(p_name), p_mentor_id, nullif(trim(p_age_group), ''), nullif(trim(p_skill_level), ''),
            p_capacity, coalesce(p_status, 'active'))
    returning id into v_id;
  else
    update public.batches
    set centre_id = p_centre_id,
        name = trim(p_name),
        mentor_id = p_mentor_id,
        age_group = nullif(trim(p_age_group), ''),
        skill_level = nullif(trim(p_skill_level), ''),
        capacity = p_capacity,
        status = coalesce(p_status, status)
    where id = p_batch_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Batch not found.' using errcode = 'P0002';
    end if;
  end if;

  delete from public.batch_schedules where batch_id = v_id;

  insert into public.batch_schedules (batch_id, weekday, start_time, end_time)
  select v_id, (s ->> 'weekday')::smallint, (s ->> 'start_time')::time, (s ->> 'end_time')::time
  from jsonb_array_elements(coalesce(p_schedules, '[]'::jsonb)) as s;

  return v_id;
end $$;
