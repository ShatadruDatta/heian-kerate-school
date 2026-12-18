-- The outbox: idempotent enqueueing, leases, retries with back-off, and channel filtering.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select isnt(private.enqueue_notification(private.current_organization_id(), 'email', 'test.welcome',
  'parent@test.local', '{}'::jsonb, 'test:welcome:1'), null::uuid, 'a message is enqueued');
select is(private.enqueue_notification(private.current_organization_id(), 'email', 'test.welcome',
  'parent@test.local', '{}'::jsonb, 'test:welcome:1'), null::uuid, 'enqueueing the same key again does nothing');
select is((select count(*) from public.notification_outbox where idempotency_key = 'test:welcome:1'), 1::bigint,
  'only one message exists for the key');
select isnt(private.enqueue_notification(private.current_organization_id(), 'whatsapp', 'test.welcome',
  '+919000000301', '{}'::jsonb, 'test:welcome:wa'), null::uuid, 'a WhatsApp message is enqueued');

set local role service_role;
select is((select count(*) from public.claim_notifications(array['email']::public.notification_channel[], 10, 60)
           where idempotency_key like 'test:welcome:%'), 1::bigint, 'only channels with a sender are claimed');
select is((select count(*) from public.claim_notifications(array['email']::public.notification_channel[], 10, 60)
           where idempotency_key = 'test:welcome:1'), 0::bigint, 'a leased message is not claimed twice');
select is(public.complete_notification((select id from public.notification_outbox where idempotency_key = 'test:welcome:1'),
  false, null, 'provider timeout'), 'pending'::public.notification_status, 'a failed send goes back to pending');
select ok((select next_attempt_at > now() from public.notification_outbox where idempotency_key = 'test:welcome:1'),
  'the retry waits (back-off)');
update public.notification_outbox set next_attempt_at = now() - interval '1 second' where idempotency_key = 'test:welcome:1';
select is((select count(*) from public.claim_notifications(array['email']::public.notification_channel[], 10, 60)
           where idempotency_key = 'test:welcome:1'), 1::bigint, 'a due retry is claimed again');
select is(public.complete_notification((select id from public.notification_outbox where idempotency_key = 'test:welcome:1'),
  true, 'msg_123', null), 'sent'::public.notification_status, 'a successful send is marked sent');

reset role;
select * from finish();
rollback;
