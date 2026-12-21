-- Additional hardening for Aron's existing owner/owner_type database.
-- Safe to apply after the Sprint 1-2 hardening, storage, and public-preview migrations.
begin;

revoke execute on function public.notify_house_watchers() from public, anon, authenticated;
revoke execute on function public.notify_message_recipient() from public, anon, authenticated;
revoke execute on function public.notify_rental_request_recipient() from public, anon, authenticated;
revoke execute on function public.notify_broker_request_created() from public, anon, authenticated;
revoke execute on function public.notify_broker_request_response() from public, anon, authenticated;

drop policy if exists "houses: anyone can browse" on public.houses;
drop policy if exists "houses: anonymous preview rows" on public.houses;
drop policy if exists "houses: authenticated users can view full listings" on public.houses;
create policy "houses: anonymous preview rows"
  on public.houses for select to anon using (true);
create policy "houses: authenticated users can view full listings"
  on public.houses for select to authenticated using (true);

revoke all on table public.houses from anon, public;
grant select (id, images, sub_city, price_monthly, is_guest_house, furnished, stay_duration_note, status, created_at)
  on table public.houses to anon;
grant select on table public.houses to authenticated;

create or replace view public.public_house_previews
with (security_barrier = true, security_invoker = true)
as
select h.id, h.images, h.sub_city, h.price_monthly, h.is_guest_house,
       h.furnished, h.stay_duration_note, h.status, h.created_at
from public.houses h;

revoke all on table public.public_house_previews from public;
grant select on table public.public_house_previews to anon, authenticated;

commit;
