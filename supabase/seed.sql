-- LOCAL DEVELOPMENT ONLY. `supabase db reset` loads this file, then supabase/demo/demo-data.sql.
-- Creates the demo staff sign-ins that the demo data refers to. On a hosted development project,
-- use `npm run seed:demo` instead: it creates the same accounts through the Auth admin API.
--
-- Local password for all four accounts: HeianLocal-2026 (the local stack is not reachable from outside).

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', v.id::uuid, 'authenticated', 'authenticated', v.email,
       extensions.crypt('HeianLocal-2026', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', v.full_name), now(), now(),
       '', '', '', ''
from (values
  ('a1000000-0000-4000-8000-000000000001', 'admin@heian.example', 'Demo Admin'),
  ('a1000000-0000-4000-8000-000000000011', 's.sen@heian.example', 'Subhajit Sen'),
  ('a1000000-0000-4000-8000-000000000012', 'a.roy@heian.example', 'Anjali Roy'),
  ('a1000000-0000-4000-8000-000000000013', 'm.das@heian.example', 'Mitali Das')
) as v(id, email, full_name)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u
where u.email like '%@heian.example'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');
