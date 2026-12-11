-- BETE House Rental System — demo listings (Addis Ababa)
-- Run AFTER bete_schema.sql, and only once (running it again creates duplicates).
--
-- Before running:
--   1. Register or create an owner user (Supabase > Authentication > Users).
--   2. A profile is created automatically. Make sure its role is 'owner' (or 'broker')
--      and set is_verified = true (this is done by an admin in the Table Editor / SQL Editor):
--        update public.profiles set is_verified = true where id = '<user id>';
--
-- The listings are attached to the first verified owner/broker profile found.

do $$
declare
  demo_owner uuid;
begin
  select id into demo_owner
  from public.profiles
  where role in ('owner', 'broker') and is_verified = true
  order by created_at
  limit 1;

  if demo_owner is null then
    raise exception 'No verified owner found. Create an owner and set is_verified = true first.';
  end if;

  insert into public.properties
    (owner_id, title, description, sub_city, neighborhood, monthly_rent,
     property_type, bedrooms, bathrooms, floor_area, furnished, status)
  values
    (demo_owner, 'Modern 2BR Apartment in Bole', 'Bright apartment near Bole Medhanialem with parking and 24/7 water.', 'Bole', 'Bole Medhanialem', 35000, 'Apartment', 2, 2, 95, true, 'Available'),
    (demo_owner, 'Cozy Studio near Piassa', 'Furnished studio in the historic center, walking distance to cafes.', 'Arada', 'Piassa', 12000, 'Studio', 1, 1, 35, true, 'Available'),
    (demo_owner, 'Spacious 3BR at Kazanchis', 'Large apartment close to offices and the light rail station.', 'Kirkos', 'Kazanchis', 48000, 'Apartment', 3, 2, 140, false, 'Available'),
    (demo_owner, 'Family House in CMC', 'Quiet 3-bedroom house with a compound and garden.', 'Bole', 'CMC', 55000, 'House', 3, 2, 180, false, 'Available'),
    (demo_owner, 'Condominium in Lideta', '2-bedroom condo on the 3rd floor, close to the main road and transport.', 'Lideta', 'Lideta', 18000, 'Condominium', 2, 1, 70, false, 'Available'),
    (demo_owner, 'Renovated 4BR House in Gerji', 'Recently renovated house with a large living room, already reserved.', 'Yeka', 'Gerji', 62000, 'House', 4, 3, 220, true, 'Reserved'),
    (demo_owner, 'Compact 1BR in Sarbet', 'Clean one-bedroom apartment for a single professional or a couple.', 'Nifas Silk-Lafto', 'Sarbet', 14000, 'Apartment', 1, 1, 45, false, 'Available');
end $$;
