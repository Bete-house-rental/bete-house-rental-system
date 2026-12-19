-- Bete House Rental System — Normalized Relational Schema (Supabase / PostgreSQL)
-- Group 6 · Introduction to Software Engineering (CoSc 3311) · Addis Ababa University

create type user_role as enum ('client', 'broker', 'owner');
create type listing_status as enum ('available', 'reserved', 'rented');

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  full_name text not null,
  email text unique not null,
  phone text not null,
  phone_private boolean default false,
  -- Client preferences
  preferred_sub_city text,
  budget_max integer,
  preferred_furnished text default 'any',
  preferred_duration text default 'flexible',
  -- Broker verification & settings
  license_number text,
  license_authority text,
  is_licensed_verified boolean default false,
  operating_sub_cities text[],
  allow_direct_text boolean default true,
  bio text,
  created_at timestamptz default now()
);

create table if not exists houses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  address text not null,
  sub_city text not null,
  neighborhood text not null,
  price_monthly integer not null check (price_monthly > 0),
  furnished boolean not null default false,
  is_guest_house boolean not null default false,
  bedrooms integer not null default 1,
  bathrooms integer not null default 1,
  area_sqm integer not null default 60,
  stay_duration_note text default 'flexible',
  status listing_status not null default 'available',
  images text[] not null default '{}',
  map_lat double precision not null,
  map_lng double precision not null,
  google_maps_url text not null,
  posted_by uuid not null references profiles(id) on delete cascade,
  posted_by_role user_role not null check (posted_by_role in ('broker', 'owner')),
  owner_client_id uuid references profiles(id),
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Enforce single-listing rule for house owners (unlimited for brokers)
create or replace function enforce_owner_single_house()
returns trigger as $$
begin
  if new.posted_by_role = 'owner' then
    if (select count(*) from houses where posted_by = new.posted_by) >= 1 then
      raise exception 'House owners can only post 1 property directly. Connect with a licensed broker for additional listings.';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger check_owner_house_limit
  before insert on houses
  for each row execute function enforce_owner_single_house();

create table if not exists house_followers (
  user_id uuid references profiles(id) on delete cascade,
  house_id uuid references houses(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, house_id)
);

create table if not exists rental_requests (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references houses(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  recipient_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'pending',
  desired_duration text,
  move_in_date date,
  initial_message text,
  created_at timestamptz default now()
);

create table if not exists broker_match_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  broker_id uuid not null references profiles(id) on delete cascade,
  house_location text not null,
  expected_rent integer not null,
  is_furnished boolean default false,
  is_guest_house boolean default false,
  property_type text,
  notes text,
  status text not null default 'pending',
  created_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null,
  sender_id uuid not null references profiles(id) on delete cascade,
  receiver_id uuid not null references profiles(id) on delete cascade,
  house_id uuid references houses(id) on delete set null,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  title_en text not null,
  title_am text not null,
  body_en text not null,
  body_am text not null,
  house_id uuid references houses(id) on delete set null,
  is_read boolean default false,
  created_at timestamptz default now()
);
