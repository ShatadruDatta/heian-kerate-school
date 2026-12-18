-- HEIAN Karate School: audit log and notification outbox.

-- ---------------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid references public.organizations (id),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  context jsonb,
  created_at timestamptz not null default now()
);
comment on column public.audit_logs.actor_id is
  'auth.uid() of the person who made the change. No foreign key, so history survives account deletion. Null for system jobs.';
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_created_idx on public.audit_logs (organization_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

create function private.prevent_audit_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Audit records cannot be changed or deleted.' using errcode = '42501';
end $$;

create trigger audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function private.prevent_audit_change();

-- Generic row-change trigger. Arguments name the key columns that identify the row.
create function private.audit_row_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  if tg_op = 'UPDATE' and v_old = v_new then
    return null;
  end if;

  insert into public.audit_logs (organization_id, actor_id, action, entity_type, entity_id, old_data, new_data)
  values (
    coalesce((v_row ->> 'organization_id')::uuid, case when tg_table_name = 'organizations' then (v_row ->> 'id')::uuid end),
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    array_to_string(array(select v_row ->> k from unnest(tg_argv) as k), ':'),
    v_old,
    v_new
  );
  return null;
end $$;

create trigger organizations_audit after insert or update or delete on public.organizations
  for each row execute function private.audit_row_change('id');
create trigger profiles_audit after update on public.profiles
  for each row execute function private.audit_row_change('id');
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.audit_row_change('user_id', 'role');
create trigger centres_audit after insert or update or delete on public.centres
  for each row execute function private.audit_row_change('id');
create trigger staff_profiles_audit after insert or update or delete on public.staff_profiles
  for each row execute function private.audit_row_change('user_id');
create trigger staff_centre_assignments_audit after insert or update or delete on public.staff_centre_assignments
  for each row execute function private.audit_row_change('user_id', 'centre_id');
create trigger batches_audit after insert or update or delete on public.batches
  for each row execute function private.audit_row_change('id');
create trigger batch_schedules_audit after insert or update or delete on public.batch_schedules
  for each row execute function private.audit_row_change('id');
create trigger students_audit after insert or update or delete on public.students
  for each row execute function private.audit_row_change('id');
create trigger guardians_audit after insert or update or delete on public.guardians
  for each row execute function private.audit_row_change('id');
create trigger student_guardians_audit after insert or update or delete on public.student_guardians
  for each row execute function private.audit_row_change('student_id', 'guardian_id');
create trigger enrollments_audit after insert or update or delete on public.enrollments
  for each row execute function private.audit_row_change('id');
create trigger settings_audit after insert or update or delete on public.settings
  for each row execute function private.audit_row_change('key');
-- student_medical_info is deliberately not copied into the audit log (sensitive health data).

alter table public.audit_logs enable row level security;
create policy "Super Admin reads the audit log" on public.audit_logs
  for select to authenticated using (private.is_super_admin_of(organization_id));

revoke all on public.audit_logs from anon, authenticated, service_role;
grant select on public.audit_logs to authenticated;
-- The server writes explicit events (e.g. "staff.invited") with the secret key.
grant select, insert on public.audit_logs to service_role;

-- ---------------------------------------------------------------------------
-- Notification outbox (email, WhatsApp, SMS). A failed message never undoes the business action.
-- ---------------------------------------------------------------------------
create type public.notification_channel as enum ('email', 'whatsapp', 'sms');
create type public.notification_status as enum ('pending', 'sending', 'sent', 'failed', 'cancelled');

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null default private.current_organization_id() references public.organizations (id),
  channel public.notification_channel not null,
  template text not null check (template ~ '^[a-z0-9_.]+$'),
  recipient_user_id uuid references public.profiles (id) on delete set null,
  recipient_address text not null,
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text not null,
  status public.notification_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts > 0),
  next_attempt_at timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, idempotency_key)
);
create index notification_outbox_due_idx on public.notification_outbox (next_attempt_at)
  where status in ('pending', 'sending');
comment on column public.notification_outbox.idempotency_key is
  'e.g. "payment_success:<payment_id>:whatsapp". Enqueueing the same key twice is a no-op.';

create trigger notification_outbox_updated_at before update on public.notification_outbox
  for each row execute function private.set_updated_at();

-- For database functions (admissions, billing) to enqueue messages inside their own transaction.
create function private.enqueue_notification(
  p_organization_id uuid,
  p_channel public.notification_channel,
  p_template text,
  p_recipient_address text,
  p_payload jsonb,
  p_idempotency_key text,
  p_recipient_user_id uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.notification_outbox
    (organization_id, channel, template, recipient_address, payload, idempotency_key, recipient_user_id)
  values
    (p_organization_id, p_channel, p_template, p_recipient_address, coalesce(p_payload, '{}'::jsonb),
     p_idempotency_key, p_recipient_user_id)
  on conflict (organization_id, idempotency_key) do nothing
  returning id into v_id;
  return v_id;
end $$;

-- Used by the dispatcher (server, secret key). Claims due messages with a lease, so two dispatcher
-- runs never send the same message, and a crashed run's messages are picked up again later.
-- p_channels: only the channels the dispatcher can currently send, so others wait untouched.
create function public.claim_notifications(
  p_channels public.notification_channel[],
  p_limit integer default 20,
  p_lease_seconds integer default 120
)
returns setof public.notification_outbox
language sql volatile set search_path = '' as $$
  update public.notification_outbox o
  set status = 'sending',
      attempts = o.attempts + 1,
      locked_until = now() + make_interval(secs => p_lease_seconds)
  where o.id in (
    select c.id from public.notification_outbox c
    where c.channel = any (p_channels)
      and c.attempts < c.max_attempts
      and (
        (c.status = 'pending' and c.next_attempt_at <= now())
        or (c.status = 'sending' and c.locked_until < now())
      )
    order by c.next_attempt_at
    limit greatest(1, least(p_limit, 100))
    for update skip locked
  )
  returning o.*
$$;

create function public.complete_notification(
  p_id uuid,
  p_success boolean,
  p_provider_message_id text default null,
  p_error text default null
) returns public.notification_status
language plpgsql volatile set search_path = '' as $$
declare
  v_status public.notification_status;
begin
  update public.notification_outbox o
  set status = case
        when p_success then 'sent'::public.notification_status
        when o.attempts >= o.max_attempts then 'failed'::public.notification_status
        else 'pending'::public.notification_status
      end,
      sent_at = case when p_success then now() end,
      provider_message_id = coalesce(p_provider_message_id, o.provider_message_id),
      last_error = case when p_success then null else left(p_error, 2000) end,
      next_attempt_at = case
        when p_success then o.next_attempt_at
        else now() + make_interval(mins => least(power(2, o.attempts), 360)::int)
      end,
      locked_until = null
  where o.id = p_id and o.status = 'sending'
  returning o.status into v_status;
  return v_status;
end $$;

alter table public.notification_outbox enable row level security;
create policy "Super Admin monitors the outbox" on public.notification_outbox
  for select to authenticated using (private.is_super_admin_of(organization_id));

revoke all on public.notification_outbox from anon, authenticated;
grant select on public.notification_outbox to authenticated;

revoke execute on function private.enqueue_notification(uuid, public.notification_channel, text, text, jsonb, text, uuid) from public;
revoke execute on function public.claim_notifications(public.notification_channel[], integer, integer) from public, anon, authenticated;
revoke execute on function public.complete_notification(uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function public.claim_notifications(public.notification_channel[], integer, integer) to service_role;
grant execute on function public.complete_notification(uuid, boolean, text, text) to service_role;
