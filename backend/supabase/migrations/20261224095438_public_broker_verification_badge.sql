-- Carry the broker's actual verification state into the public listing preview.
-- This prevents the detail modal from labeling every broker as verified.
begin;

drop view if exists public.public_house_previews;
drop function if exists private.get_public_house_previews();

create function private.get_public_house_previews()
returns table (
  id uuid,
  images text[],
  sub_city text,
  price_monthly integer,
  is_guest_house boolean,
  furnished boolean,
  stay_duration_note public.stay_duration,
  status public.listing_status,
  created_at timestamptz,
  neighborhood text,
  bedrooms integer,
  bathrooms integer,
  area_sqm integer,
  updated_at timestamptz,
  title text,
  description text,
  address text,
  map_lat double precision,
  map_lng double precision,
  google_maps_url text,
  posted_by_role public.user_role,
  owner_name text,
  owner_role public.user_role,
  owner_is_licensed_verified boolean
)
language sql
stable
security definer
set search_path = ''
as $function$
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
    p.full_name as owner_name,
    case
      when p.owner_type = 'broker'::public.owner_type
        or p.role = 'broker'::public.user_role
      then 'broker'::public.user_role
      else 'owner'::public.user_role
    end as owner_role,
    case
      when p.owner_type = 'broker'::public.owner_type
        or p.role = 'broker'::public.user_role
      then coalesce(p.is_licensed_verified, false)
      else false
    end as owner_is_licensed_verified
  from public.houses h
  join public.profiles p on p.id = h.posted_by
  where h.status in ('available'::public.listing_status, 'reserved'::public.listing_status)
    and nullif(trim(p.phone), '') is not null;
$function$;

revoke all on function private.get_public_house_previews() from public;
grant execute on function private.get_public_house_previews() to anon, authenticated;

create view public.public_house_previews
with (security_barrier = true, security_invoker = true)
as
select * from private.get_public_house_previews();

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

commit;
