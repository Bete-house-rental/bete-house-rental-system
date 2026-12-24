-- Keep the public profile-directory view invoker-secured while moving its
-- narrowly scoped SECURITY DEFINER helper out of the exposed public schema.
begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.get_public_profiles()
returns table (
  id uuid,
  role public.user_role,
  full_name text,
  phone text,
  phone_private boolean,
  license_number text,
  license_authority text,
  is_licensed_verified boolean,
  operating_sub_cities text[],
  specialization text,
  allow_direct_text boolean,
  bio text,
  commission_note text,
  owner_sub_city text,
  created_at timestamptz,
  owner_type public.owner_type
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id,
    p.role,
    p.full_name,
    case
      when p.phone_private and p.id is distinct from auth.uid() then null::text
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
  where auth.uid() is not null
    and (
      p.role = 'broker'::public.user_role
      or (p.role = 'owner'::public.user_role and p.owner_type = 'broker'::public.owner_type)
      or p.id = auth.uid()
      or exists (select 1 from public.houses h where h.posted_by = p.id)
      or exists (
        select 1 from public.rental_requests r
        where (r.client_id = p.id and r.recipient_id = auth.uid())
           or (r.recipient_id = p.id and r.client_id = auth.uid())
      )
      or exists (
        select 1 from public.broker_match_requests b
        where (b.owner_id = p.id and b.broker_id = auth.uid())
           or (b.broker_id = p.id and b.owner_id = auth.uid())
      )
      or exists (
        select 1 from public.broker_owner_links l
        where (l.owner_id = p.id and l.broker_id = auth.uid())
           or (l.broker_id = p.id and l.owner_id = auth.uid())
      )
      or exists (
        select 1 from public.messages m
        where (m.sender_id = p.id and m.receiver_id = auth.uid())
           or (m.receiver_id = p.id and m.sender_id = auth.uid())
      )
    );
$function$;

revoke all on function private.get_public_profiles() from public, anon;
grant execute on function private.get_public_profiles() to authenticated;

create or replace view public.public_profiles
with (security_invoker = true)
as
select * from private.get_public_profiles();

revoke all on table public.public_profiles from public, anon;
grant select on table public.public_profiles to authenticated;

drop function if exists public.get_public_profiles();

commit;
