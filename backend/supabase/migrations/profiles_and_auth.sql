-- =====================================================================
-- BETE House Rental System — Migration: profiles_and_auth.sql
-- Purpose: Non-destructively add owner_type ('landlord' | 'broker'),
--          keep main role as 'client' or 'owner', migrate existing
--          broker/owner rows safely, and update triggers & view.
-- Idempotent: Safe to run on top of an already-applied schema.sql.
-- =====================================================================

-- 1. Create owner_type enum if missing
do $$
begin
  if not exists (select 1 from pg_type where typname = 'owner_type') then
    create type owner_type as enum ('landlord', 'broker');
  end if;
end $$;

-- 2. Add owner_type column to profiles if missing
alter table public.profiles
  add column if not exists owner_type owner_type;

-- 3. Non-destructively migrate existing rows to role ('client' | 'owner') + owner_type
--    Note: 'broker' remains in the user_role enum for backward compatibility
--    (no enum values are dropped or tables recreated).
update public.profiles
set
  owner_type = 'broker'::owner_type,
  role = 'owner'::user_role
where role = 'broker'::user_role;

update public.profiles
set owner_type = 'landlord'::owner_type
where role = 'owner'::user_role
  and owner_type is null;

update public.profiles
set owner_type = null
where role = 'client'::user_role
  and owner_type is not null;

-- 4. Enforce valid role + owner_type combinations
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_role_owner_type_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_owner_type_check check (
        (role = 'client'::user_role and owner_type is null)
        or (role = 'owner'::user_role and owner_type in ('landlord'::owner_type, 'broker'::owner_type))
      );
  end if;
end $$;

-- 5. Add composite index for role + owner_type queries
create index if not exists idx_profiles_role_owner_type
  on public.profiles (role, owner_type);

-- 6. Update house posting rules to read role + owner_type
--    - Only owners (landlord or broker) may post houses.
--    - Landlords are limited to 1 direct listing; brokers are unlimited.
--    - houses.posted_by_role remains 'broker' for brokers and 'owner' for landlords
--      to preserve existing listings and constraints without destructive changes.
create or replace function public.enforce_house_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  poster_role user_role;
  poster_owner_type owner_type;
begin
  select role, owner_type
  into poster_role, poster_owner_type
  from public.profiles
  where id = new.posted_by;

  if poster_role is distinct from 'owner'::user_role
     or poster_owner_type is null then
    raise exception 'Only brokers or landlords (owner accounts) can post houses.';
  end if;

  -- Always trust the profile, never the value sent by the client
  if poster_owner_type = 'broker'::owner_type then
    new.posted_by_role := 'broker'::user_role;
  else
    new.posted_by_role := 'owner'::user_role;
    -- One-house rule: landlords may post 1 property directly; brokers are unlimited
    perform pg_advisory_xact_lock(hashtext(new.posted_by::text));
    if exists (select 1 from public.houses where posted_by = new.posted_by) then
      raise exception 'Landlords can only post 1 property directly. Connect with a licensed broker for additional listings.';
    end if;
  end if;

  -- A represented owner must be a landlord account
  if new.owner_client_id is not null then
    if not exists (
      select 1 from public.profiles
      where id = new.owner_client_id
        and role = 'owner'::user_role
        and owner_type = 'landlord'::owner_type
    ) then
      raise exception 'owner_client_id must belong to a landlord account.';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_house_rules() from public, anon, authenticated;

-- 7. Update broker/owner role integrity trigger for owner_type
create or replace function public.enforce_broker_owner_roles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = new.broker_id
      and role = 'owner'::user_role
      and owner_type = 'broker'::owner_type
  ) then
    raise exception 'broker_id must belong to a broker account.';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = new.owner_id
      and role = 'owner'::user_role
      and owner_type = 'landlord'::owner_type
  ) then
    raise exception 'owner_id must belong to a landlord account.';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_broker_owner_roles() from public, anon, authenticated;

-- 8. Update signup trigger: create profile automatically with role + owner_type
--    Note: is_licensed_verified is NEVER read from user metadata; always starts false.
--    Note: Passwords and security answers are NEVER stored in profiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  raw_role text := lower(trim(coalesce(meta->>'role', '')));
  raw_owner_type text := lower(trim(coalesce(meta->>'owner_type', '')));
  v_role user_role;
  v_owner_type owner_type;
  v_name text;
  v_phone text;
  v_phone_private boolean;
begin
  -- Preserve agreed account structure: main role is 'client' or 'owner'.
  -- If a legacy caller passes role='broker', map it cleanly to owner + broker.
  if raw_role = 'broker' then
    v_role := 'owner'::user_role;
    v_owner_type := 'broker'::owner_type;
  elsif raw_role = 'owner' then
    v_role := 'owner'::user_role;
    if raw_owner_type = 'broker' then
      v_owner_type := 'broker'::owner_type;
    else
      v_owner_type := 'landlord'::owner_type;
    end if;
  else
    v_role := 'client'::user_role;
    v_owner_type := null;
  end if;

  v_name := coalesce(nullif(trim(meta->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(meta->>'phone'), '');
  v_phone_private := coalesce(lower(meta->>'phone_private') = 'true', false);

  if v_role = 'client'::user_role then
    insert into public.profiles (
      id, role, owner_type, full_name, email, phone, phone_private,
      preferred_sub_city, budget_max, preferred_furnished, preferred_duration, household_size
    ) values (
      new.id, v_role, null, v_name, lower(trim(new.email)), v_phone, v_phone_private,
      nullif(trim(meta->>'preferred_sub_city'), ''),
      case when meta->>'budget_max' ~ '^[0-9]{1,9}$' then (meta->>'budget_max')::integer end,
      case when meta->>'preferred_furnished' in ('any', 'furnished', 'unfurnished')
           then (meta->>'preferred_furnished')::furnished_pref else 'any'::furnished_pref end,
      case when meta->>'preferred_duration' in ('flexible', 'short', '6_months', '1_year_plus')
           then (meta->>'preferred_duration')::stay_duration else 'flexible'::stay_duration end,
      nullif(trim(meta->>'household_size'), '')
    )
    on conflict (id) do nothing;

  elsif v_owner_type = 'broker'::owner_type then
    insert into public.profiles (
      id, role, owner_type, full_name, email, phone, phone_private,
      license_number, license_authority, is_licensed_verified, operating_sub_cities,
      specialization, allow_direct_text, bio
    ) values (
      new.id, v_role, v_owner_type, v_name, lower(trim(new.email)), v_phone, v_phone_private,
      nullif(trim(meta->>'license_number'), ''),
      nullif(trim(meta->>'license_authority'), ''),
      false,
      case when jsonb_typeof(meta->'operating_sub_cities') = 'array'
           then array(select jsonb_array_elements_text(meta->'operating_sub_cities'))
           else '{}'::text[] end,
      nullif(trim(meta->>'specialization'), ''),
      coalesce(lower(meta->>'allow_direct_text') <> 'false', true),
      nullif(trim(meta->>'bio'), '')
    )
    on conflict (id) do nothing;

  else
    insert into public.profiles (
      id, role, owner_type, full_name, email, phone, phone_private,
      owner_sub_city, owner_rent_estimate
    ) values (
      new.id, v_role, v_owner_type, v_name, lower(trim(new.email)), v_phone, v_phone_private,
      nullif(trim(meta->>'owner_sub_city'), ''),
      case when meta->>'owner_rent_estimate' ~ '^[0-9]{1,9}$'
           then (meta->>'owner_rent_estimate')::integer end
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 9. Protect immutable profile columns (now includes owner_type)
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.role := old.role;
    new.owner_type := old.owner_type;
    new.email := old.email;
    new.is_licensed_verified := old.is_licensed_verified;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;

create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 10. Update public_profiles view (append owner_type at the end for CREATE OR REPLACE VIEW)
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
where (p.role = 'owner'::user_role and p.owner_type = 'broker'::owner_type)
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

grant select on public.public_profiles to anon, authenticated;
