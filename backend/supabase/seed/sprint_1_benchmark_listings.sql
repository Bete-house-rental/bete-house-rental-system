-- Optional Sprint 1 performance dataset: 1,000 synthetic listings.
-- STAGING / LOCAL DEMO ONLY. NEVER run this against production.
-- Run after sprint_1_demo_listings.sql or independently on a staging database.
-- Re-running replaces only benchmark rows created by this script.

begin;

do $$
declare
  v_owner uuid;
begin
  select p.id
    into v_owner
  from public.profiles p
  where p.role = 'owner'
    and p.owner_type = 'broker'
    and p.is_licensed_verified = true
    and nullif(trim(p.phone), '') is not null
  order by p.created_at
  limit 1;

  if v_owner is null then
    raise exception 'No license-verified demo broker profile found. Create a staging broker account, complete its license review, and add a contact phone first.';
  end if;

  delete from public.houses
  where posted_by = v_owner
    and title like 'BETE Sprint 1 Benchmark Listing %';

  insert into public.houses (
    title, description, address, sub_city, neighborhood,
    price_monthly, furnished, is_guest_house, bedrooms, bathrooms,
    area_sqm, stay_duration_note, status, images,
    map_lat, map_lng, google_maps_url, posted_by, posted_by_role
  )
  select
    'BETE Sprint 1 Benchmark Listing ' || lpad(g.n::text, 4, '0'),
    'SYNTHETIC BENCHMARK DATA — not a real property. Do not contact or visit.',
    'Benchmark address ' || g.n,
    c.sub_city,
    c.sub_city || ' Benchmark Neighborhood ' || ((g.n % 8) + 1),
    15000 + ((g.n * 137) % 90000),
    (g.n % 2 = 0),
    (g.n % 5 = 0),
    (g.n % 6),
    1 + (g.n % 3),
    30 + ((g.n * 17) % 400),
    case g.n % 4
      when 0 then 'flexible'::public.stay_duration
      when 1 then 'short'::public.stay_duration
      when 2 then '6_months'::public.stay_duration
      else '1_year_plus'::public.stay_duration
    end,
    case g.n % 3
      when 0 then 'rented'::public.listing_status
      when 1 then 'available'::public.listing_status
      else 'reserved'::public.listing_status
    end,
    '{}'::text[],
    c.map_lat,
    c.map_lng,
    'https://maps.google.com/?q=' || c.map_lat || ',' || c.map_lng,
    v_owner,
    'broker'::public.user_role
  from generate_series(1, 1000) as g(n)
  join (
    values
      (1, 'Bole', 8.9974::double precision, 38.7892::double precision),
      (2, 'Yeka', 9.0195::double precision, 38.8421::double precision),
      (3, 'Kirkos', 9.0156::double precision, 38.7654::double precision),
      (4, 'Lideta', 9.0112::double precision, 38.7418::double precision),
      (5, 'Arada', 9.0355::double precision, 38.7521::double precision),
      (6, 'Gulele', 9.0542::double precision, 38.7445::double precision),
      (7, 'Nifas Silk-Lafto', 8.9922::double precision, 38.7388::double precision),
      (8, 'Kolfe Keranio', 9.0102::double precision, 38.7045::double precision),
      (9, 'Akaky Kaliti', 8.8981::double precision, 38.7791::double precision),
      (10, 'Lemi Kura', 9.0265::double precision, 38.8762::double precision)
  ) as c(city_id, sub_city, map_lat, map_lng)
    on c.city_id = ((g.n - 1) % 10) + 1;
end $$;


-- Confirm the optional benchmark generated exactly 1,000 synthetic rows.
do $
declare
  v_count integer;
begin
  select count(*)
    into v_count
  from public.houses
  where title like 'BETE Sprint 1 Benchmark Listing %';

  if v_count <> 1000 then
    raise exception 'Sprint 1 benchmark expected 1,000 rows; found %.', v_count;
  end if;
end $;

commit;
