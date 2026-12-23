-- Public homepage and restricted listing previews.
-- Apply AFTER the existing Sprint 1 + Sprint 2 setup migrations.
-- Visitors can query only the columns exposed by public_house_previews.
begin;

-- Anonymous users may query only the preview columns. Column-level grants plus
-- RLS keep the full listing row unavailable to the anon API role.
drop policy if exists "houses: anyone can browse" on public.houses;
drop policy if exists "houses: anonymous preview rows" on public.houses;
drop policy if exists "houses: authenticated users can view full listings" on public.houses;
create policy "houses: anonymous preview rows"
  on public.houses for select to anon
  using (true);
create policy "houses: authenticated users can view full listings"
  on public.houses for select to authenticated
  using (true);

revoke all on table public.houses from anon, public;
grant select (id, images, sub_city, neighborhood, price_monthly, is_guest_house, furnished, bedrooms, bathrooms, area_sqm, stay_duration_note, status, updated_at, created_at)
  on table public.houses to anon;
grant select on table public.houses to authenticated;

-- This owner-rights view deliberately exposes only the public preview fields.
-- It does not include title, description, address, map coordinates, poster IDs,
-- owner IDs, contact details, or broker information.
create or replace view public.public_house_previews
with (security_barrier = true, security_invoker = true)
as
select
  h.id,
  h.images,
  h.sub_city,
  h.neighborhood,
  h.price_monthly,
  h.is_guest_house,
  h.furnished,
  h.bedrooms,
  h.bathrooms,
  h.area_sqm,
  h.stay_duration_note,
  h.status,
  h.updated_at,
  h.created_at
from public.houses h;

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

-- Broker and owner profile details must not be readable by anonymous visitors.
-- Authenticated workflows continue to use the existing public_profiles view.
revoke all on table public.public_profiles from anon, public;
grant select on table public.public_profiles to authenticated;

commit;
