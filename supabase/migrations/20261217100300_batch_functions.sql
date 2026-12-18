-- HEIAN Karate School: save a batch and its weekly schedule in one transaction.
-- SECURITY INVOKER: row-level security applies exactly as if the caller wrote the rows directly,
-- so a Centre Manager can only save batches at their own centres.

create function public.save_batch(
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
      raise exception 'Batch not found, or you don''t manage its centre.' using errcode = 'P0002';
    end if;
  end if;

  delete from public.batch_schedules where batch_id = v_id;

  insert into public.batch_schedules (batch_id, weekday, start_time, end_time)
  select v_id, (s ->> 'weekday')::smallint, (s ->> 'start_time')::time, (s ->> 'end_time')::time
  from jsonb_array_elements(coalesce(p_schedules, '[]'::jsonb)) as s;

  return v_id;
end $$;

revoke execute on function public.save_batch(uuid, uuid, text, uuid, text, text, integer, public.record_status, jsonb) from public, anon;
grant execute on function public.save_batch(uuid, uuid, text, uuid, text, text, integer, public.record_status, jsonb) to authenticated;
