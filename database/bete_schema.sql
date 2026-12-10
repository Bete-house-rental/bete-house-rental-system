-- BETE House Rental System — MVP schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  role text not null check (role in ('tenant', 'owner', 'broker')),
  agency_name text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  sub_city text not null,
  neighborhood text not null default '',
  monthly_rent numeric(12,2) not null check (monthly_rent > 0),
  property_type text not null default 'Apartment',
  bedrooms integer not null default 0 check (bedrooms >= 0),
  bathrooms integer not null default 0 check (bathrooms >= 0),
  floor_area numeric(10,2) check (floor_area is null or floor_area > 0),
  furnished boolean not null default false,
  image_url text,
  status text not null default 'Available'
    check (status in ('Available', 'Reserved', 'Occupied')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_status_idx on public.properties(status);
create index if not exists properties_sub_city_idx on public.properties(sub_city);
create index if not exists properties_rent_idx on public.properties(monthly_rent);
create index if not exists properties_owner_idx on public.properties(owner_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, role, agency_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'New User'),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('tenant', 'owner', 'broker')
      then new.raw_user_meta_data ->> 'role'
      else 'tenant'
    end,
    nullif(new.raw_user_meta_data ->> 'agency_name', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists properties_updated_at on public.properties;
create trigger properties_updated_at
before update on public.properties
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.properties enable row level security;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

-- Intentionally no client-side profile UPDATE policy. Role and verification are admin-controlled.

-- Helper for the public listings policy. Anonymous visitors cannot read public.profiles
-- (RLS only lets users read their own row), so a plain EXISTS subquery inside the
-- listings policy always fails for them and hides every listing. This SECURITY DEFINER
-- function returns only true/false and exposes no profile data.
create or replace function public.is_owner_verified(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = owner and p.is_verified = true
  );
$$;

revoke all on function public.is_owner_verified(uuid) from public;
grant execute on function public.is_owner_verified(uuid) to anon, authenticated;

drop policy if exists "Read available verified listings" on public.properties;
create policy "Read available verified listings"
on public.properties for select
to anon, authenticated
using (
  status <> 'Occupied'
  and public.is_owner_verified(owner_id)
);

drop policy if exists "Owners read own listings" on public.properties;
create policy "Owners read own listings"
on public.properties for select
to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Verified owners insert listings" on public.properties;
create policy "Verified owners insert listings"
on public.properties for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_verified = true
      and p.role in ('owner', 'broker')
  )
);

drop policy if exists "Owners update own listings" on public.properties;
create policy "Owners update own listings"
on public.properties for update
to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Owners delete own listings" on public.properties;
create policy "Owners delete own listings"
on public.properties for delete
to authenticated
using (owner_id = (select auth.uid()));

-- Authenticated users can request the owner's phone for a valid public listing.
-- Anonymous visitors cannot execute this function.
create or replace function public.get_owner_phone(p_property_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select prof.phone
  from public.properties prop
  join public.profiles prof on prof.id = prop.owner_id
  where prop.id = p_property_id
    and prop.status <> 'Occupied'
    and prof.is_verified = true
    and auth.uid() is not null
  limit 1;
$$;

revoke all on function public.get_owner_phone(uuid) from public;
grant execute on function public.get_owner_phone(uuid) to authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.properties to anon, authenticated;
grant select on public.profiles to authenticated;
grant insert, update, delete on public.properties to authenticated;
