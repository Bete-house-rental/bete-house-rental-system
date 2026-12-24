-- Sprint 1 demo seed: 20 clearly labelled, synthetic listings across Addis Ababa.
-- STAGING / LOCAL DEMO ONLY. NEVER run this against production.
-- Uses an existing license-verified staging broker profile with a non-empty phone; email confirmation is not required.
-- Re-running replaces only rows carrying this script's unique demo title prefix.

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
    and title like 'BETE Sprint 1 Demo Listing %';

  insert into public.houses (
    title, description, address, sub_city, neighborhood,
    price_monthly, furnished, is_guest_house, bedrooms, bathrooms,
    area_sqm, stay_duration_note, status, images,
    map_lat, map_lng, google_maps_url, posted_by, posted_by_role
  )
  values
    ('BETE Sprint 1 Demo Listing 01 — Bole Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 01', 'Bole', 'Bole Atlas', 42000, true, false, 2, 1, 95, 'flexible', 'available', '{}', 8.9974, 38.7892, 'https://maps.google.com/?q=8.9974,38.7892', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 02 — Bole Family Home', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 02', 'Bole', 'Bole Rwanda', 65000, false, false, 3, 2, 140, '1_year_plus', 'available', '{}', 8.9974, 38.7892, 'https://maps.google.com/?q=8.9974,38.7892', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 03 — Bole Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 03', 'Bole', 'Bole Medhanialem', 28000, true, true, 1, 1, 55, 'short', 'reserved', '{}', 8.9974, 38.7892, 'https://maps.google.com/?q=8.9974,38.7892', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 04 — Bole Studio', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 04', 'Bole', 'Bole Bulbula', 18000, false, false, 0, 1, 42, 'flexible', 'rented', '{}', 8.9974, 38.7892, 'https://maps.google.com/?q=8.9974,38.7892', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 05 — Yeka Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 05', 'Yeka', 'CMC', 36000, true, false, 2, 1, 88, '6_months', 'available', '{}', 9.0195, 38.8421, 'https://maps.google.com/?q=9.0195,38.8421', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 06 — Yeka Family Home', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 06', 'Yeka', 'Kotebe', 52000, false, false, 3, 2, 155, '1_year_plus', 'available', '{}', 9.0195, 38.8421, 'https://maps.google.com/?q=9.0195,38.8421', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 07 — Yeka Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 07', 'Yeka', 'Megenagna', 24000, true, true, 1, 1, 60, 'short', 'reserved', '{}', 9.0195, 38.8421, 'https://maps.google.com/?q=9.0195,38.8421', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 08 — Kirkos Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 08', 'Kirkos', 'Kazanchis', 58000, true, false, 2, 2, 110, 'flexible', 'available', '{}', 9.0156, 38.7654, 'https://maps.google.com/?q=9.0156,38.7654', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 09 — Kirkos Studio', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 09', 'Kirkos', 'Meskel Square', 22000, false, false, 0, 1, 45, '6_months', 'available', '{}', 9.0156, 38.7654, 'https://maps.google.com/?q=9.0156,38.7654', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 10 — Kirkos Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 10', 'Kirkos', 'Bambis', 31000, true, true, 1, 1, 65, 'short', 'rented', '{}', 9.0156, 38.7654, 'https://maps.google.com/?q=9.0156,38.7654', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 11 — Arada Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 11', 'Arada', 'Piassa', 33000, false, false, 2, 1, 82, 'flexible', 'available', '{}', 9.0355, 38.7521, 'https://maps.google.com/?q=9.0355,38.7521', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 12 — Arada Family Home', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 12', 'Arada', 'Shiro Meda', 47000, true, false, 3, 2, 130, '1_year_plus', 'available', '{}', 9.0355, 38.7521, 'https://maps.google.com/?q=9.0355,38.7521', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 13 — Arada Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 13', 'Arada', 'Entoto', 19000, false, true, 1, 1, 48, 'short', 'reserved', '{}', 9.0355, 38.7521, 'https://maps.google.com/?q=9.0355,38.7521', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 14 — Lideta Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 14', 'Lideta', 'Lideta', 39000, true, false, 2, 2, 100, '6_months', 'available', '{}', 9.0112, 38.7418, 'https://maps.google.com/?q=9.0112,38.7418', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 15 — Lideta Studio', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 15', 'Lideta', 'Tewodros', 17000, false, false, 0, 1, 38, 'flexible', 'available', '{}', 9.0112, 38.7418, 'https://maps.google.com/?q=9.0112,38.7418', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 16 — Lideta Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 16', 'Lideta', 'Sebategna', 26000, true, true, 1, 1, 58, 'short', 'rented', '{}', 9.0112, 38.7418, 'https://maps.google.com/?q=9.0112,38.7418', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 17 — Gulele Apartment', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 17', 'Gulele', 'Gulele', 25000, false, false, 2, 1, 76, 'flexible', 'available', '{}', 9.0542, 38.7445, 'https://maps.google.com/?q=9.0542,38.7445', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 18 — Gulele Family Home', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 18', 'Gulele', 'Addisu Gebeya', 44000, true, false, 3, 2, 145, '1_year_plus', 'available', '{}', 9.0542, 38.7445, 'https://maps.google.com/?q=9.0542,38.7445', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 19 — Gulele Guest House', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 19', 'Gulele', 'Ras Desta', 21000, false, true, 1, 1, 52, 'short', 'reserved', '{}', 9.0542, 38.7445, 'https://maps.google.com/?q=9.0542,38.7445', v_owner, 'broker'),
    ('BETE Sprint 1 Demo Listing 20 — Gulele Villa', 'SYNTHETIC DEMO DATA — not a real property. Do not contact or visit.', 'Demo address 20', 'Gulele', 'Gulele Hills', 98000, true, false, 4, 3, 240, '1_year_plus', 'rented', '{}', 9.0542, 38.7445, 'https://maps.google.com/?q=9.0542,38.7445', v_owner, 'broker');
end $$;


-- Fail loudly if the demo dataset drifts from Sprint 1 acceptance criteria.
do $
declare
  v_count integer;
  v_sub_cities integer;
  v_statuses integer;
begin
  select count(*), count(distinct sub_city), count(distinct status)
    into v_count, v_sub_cities, v_statuses
  from public.houses
  where title like 'BETE Sprint 1 Demo Listing %';

  if v_count <> 20 then
    raise exception 'Sprint 1 demo seed expected 20 rows; found %.', v_count;
  end if;
  if v_sub_cities < 5 then
    raise exception 'Sprint 1 demo seed must cover at least 5 sub-cities; found %.', v_sub_cities;
  end if;
  if v_statuses < 3 then
    raise exception 'Sprint 1 demo seed must include Available, Reserved, and Rented statuses.';
  end if;
end $;

commit;
