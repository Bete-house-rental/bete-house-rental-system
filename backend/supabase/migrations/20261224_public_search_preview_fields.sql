-- Expand the anonymous listing preview to support every Sprint 1 search filter.
-- Keep the view invoker-secured and expose only non-sensitive listing fields.
begin;

create or replace view public.public_house_previews
with (security_barrier = true, security_invoker = true)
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
  h.created_at,
  h.neighborhood,
  h.bedrooms,
  h.bathrooms,
  h.area_sqm,
  h.updated_at
from public.houses h
where h.status in ('available', 'reserved');

grant select (
  id,
  images,
  sub_city,
  price_monthly,
  is_guest_house,
  furnished,
  stay_duration_note,
  status,
  created_at,
  neighborhood,
  bedrooms,
  bathrooms,
  area_sqm,
  updated_at
) on public.houses to anon;

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

commit;
