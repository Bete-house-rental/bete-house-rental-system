-- Sprint 2 US-16: editable agency name on user profiles.
begin;
alter table public.profiles add column if not exists agency_name text;
commit;
