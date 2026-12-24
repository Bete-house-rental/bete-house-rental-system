-- Expose the Sprint 1 public detail fields without exposing owner contact data.
-- The public view remains SECURITY INVOKER; owner name/role come from a narrow
-- helper in the non-exposed private schema. Phone and email are never returned.
begin;

grant usage on schema private to anon, authenticated;

create or replace function private.get_public_listing_owners()
returns table (
  id uuid,
  owner_name text,
  owner_role public.user_role
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id,
    p.full_name,
    case
      when p.owner_type = 'broker'::public.owner_type
        or p.role = 'broker'::public.user_role
      then 'broker'::public.user_role
      else 'owner'::public.user_role
    end as owner_role
  from public.profiles p
  where nullif(trim(p.phone), '') is not null
    and exists (
      select 1
      from public.houses h
      where h.posted_by = p.id
        and h.status in ('available'::public.listing_status, 'reserved'::public.listing_status)
    );
$function$;

revoke all on function private.get_public_listing_owners() from public;
grant execute on function private.get_public_listing_owners() to anon, authenticated;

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
  h.updated_at,
  h.title,
  h.description,
  h.address,
  h.map_lat,
  h.map_lng,
  h.google_maps_url,
  h.posted_by_role,
  owners.owner_name,
  owners.owner_role
from public.houses h
join private.get_public_listing_owners() owners on owners.id = h.posted_by
where h.status in ('available'::public.listing_status, 'reserved'::public.listing_status);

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
  updated_at,
  title,
  description,
  address,
  map_lat,
  map_lng,
  google_maps_url,
  posted_by_role
) on public.houses to anon;

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

commit;
