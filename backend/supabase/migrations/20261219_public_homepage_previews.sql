-- Public homepage and restricted listing previews.
-- Apply AFTER the existing Sprint 1 + Sprint 2 setup migrations.
-- Visitors can query only the columns exposed by public_house_previews.
begin;

-- Remove anonymous access to complete listing rows. Authenticated users retain
-- full listing access, subject to the existing authenticated RLS policies.
drop policy if exists "houses: anyone can browse" on public.houses;
drop policy if exists "houses: authenticated users can view full listings" on public.houses;
create policy "houses: authenticated users can view full listings"
  on public.houses for select to authenticated
  using (true);

revoke all on table public.houses from anon, public;
grant select on table public.houses to authenticated;

-- This owner-rights view deliberately exposes only the public preview fields.
-- It does not include title, description, address, map coordinates, poster IDs,
-- owner IDs, contact details, bedroom/bathroom counts, or broker information.
create or replace view public.public_house_previews
with (security_barrier = true)
as
select
  h.id,
  h.images,
  h.sub_city,
  h.price_monthly,
  h.is_guest_house,
  h.furnished,
  h.stay_duration_note,
  h.status,
  h.created_at
from public.houses h;

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

-- Broker and owner profile details must not be readable by anonymous visitors.
-- Authenticated workflows continue to use the existing public_profiles view.
revoke all on table public.public_profiles from anon, public;
grant select on table public.public_profiles to authenticated;

commit;
