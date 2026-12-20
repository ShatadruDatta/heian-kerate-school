-- When each person's sign-in password was last set, for the Password column on the Super Admin's
-- Centres page. Supabase Auth keeps only the password hash, with no date, so triggers on auth.users
-- record the time whenever the hash changes: an invitation accepted, a reset by email, a change by
-- the person, or a new password set by the Super Admin. The password itself is never stored here.

alter table public.profiles add column password_set_at timestamptz;
comment on column public.profiles.password_set_at is
  'When the sign-in password was last set or changed. Null: no password yet, or set before 21 Dec 2026.';

create function private.record_password_set() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set password_set_at = now() where id = new.id;
  return null;
end $$;

-- Accounts created with a password (the demo seed). Named to fire after on_auth_user_created
-- (triggers on the same event run in name order), which inserts the profile row.
create trigger on_auth_user_password_created
  after insert on auth.users
  for each row
  when (coalesce(new.encrypted_password, '') <> '')
  execute function private.record_password_set();

create trigger on_auth_user_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (coalesce(new.encrypted_password, '') <> '' and old.encrypted_password is distinct from new.encrypted_password)
  execute function private.record_password_set();
