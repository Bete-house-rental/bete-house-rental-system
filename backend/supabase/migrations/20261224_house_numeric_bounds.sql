-- Enforce Sprint 1 listing numeric acceptance criteria in PostgreSQL,
-- not only in browser form controls.
begin;

alter table public.houses
  drop constraint if exists houses_price_positive,
  drop constraint if exists houses_bedrooms_min,
  drop constraint if exists houses_bathrooms_min,
  drop constraint if exists houses_area_positive;

alter table public.houses
  add constraint houses_price_range
    check (price_monthly between 500 and 10000000),
  add constraint houses_bedrooms_range
    check (bedrooms between 0 and 20),
  add constraint houses_bathrooms_range
    check (bathrooms between 1 and 15),
  add constraint houses_area_range
    check (area_sqm between 10 and 5000);

commit;
