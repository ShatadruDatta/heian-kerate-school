-- The public website lists instructors by name. Visitors can't read profiles (they hold email and
-- phone), so this definer function returns only the public fields of staff who opted in.

create function public.website_instructors()
returns table (
  user_id uuid,
  full_name text,
  title text,
  rank_title text,
  qualifications text,
  bio text,
  photo_path text,
  centres text[]
)
language sql stable security definer set search_path = '' as $$
  select sp.user_id,
         p.full_name,
         sp.title,
         sp.rank_title,
         sp.qualifications,
         sp.bio,
         sp.photo_path,
         coalesce(array_agg(c.name order by c.code) filter (where c.id is not null), '{}')
  from public.staff_profiles sp
  join public.profiles p on p.id = sp.user_id and p.is_active
  left join public.staff_centre_assignments a on a.user_id = sp.user_id
  left join public.centres c on c.id = a.centre_id and c.status = 'active'
  where sp.show_on_website
    and sp.organization_id = private.current_organization_id()
  group by sp.user_id, p.full_name, sp.title, sp.rank_title, sp.qualifications, sp.bio, sp.photo_path
  order by p.full_name
$$;

comment on function public.website_instructors() is
  'Public instructor cards for the website: name, title, rank, bio and active centres. No contact details.';

revoke execute on function public.website_instructors() from public;
grant execute on function public.website_instructors() to anon, authenticated;
