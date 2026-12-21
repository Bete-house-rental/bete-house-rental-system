-- Expose verified broker profiles using Aron's owner_type account model.
-- The public_profiles view remains available to authenticated users only.
begin;

create or replace view public.public_profiles as
select
  p.id,
  p.role,
  p.full_name,
  case
    when p.phone_private and p.id is distinct from (select auth.uid()) then null
    else p.phone
  end as phone,
  p.phone_private,
  p.license_number,
  p.license_authority,
  p.is_licensed_verified,
  p.operating_sub_cities,
  p.specialization,
  p.allow_direct_text,
  p.bio,
  p.commission_note,
  p.owner_sub_city,
  p.created_at,
  p.owner_type
from public.profiles p
where p.role = 'broker'
   or (p.role = 'owner' and p.owner_type = 'broker')
   or p.id = (select auth.uid())
   or exists (select 1 from public.houses h where h.posted_by = p.id)
   or exists (
        select 1 from public.rental_requests r
        where (r.client_id = p.id and r.recipient_id = (select auth.uid()))
           or (r.recipient_id = p.id and r.client_id = (select auth.uid())))
   or exists (
        select 1 from public.broker_match_requests b
        where (b.owner_id = p.id and b.broker_id = (select auth.uid()))
           or (b.broker_id = p.id and b.owner_id = (select auth.uid())))
   or exists (
        select 1 from public.broker_owner_links l
        where (l.owner_id = p.id and l.broker_id = (select auth.uid()))
           or (l.broker_id = p.id and l.owner_id = (select auth.uid())))
   or exists (
        select 1 from public.messages m
        where (m.sender_id = p.id and m.receiver_id = (select auth.uid()))
           or (m.receiver_id = p.id and m.sender_id = (select auth.uid())));

revoke all on table public.public_profiles from public, anon;
grant select on table public.public_profiles to authenticated;

commit;
