-- =====================================================================
-- BETE House Rental System — Database Schema (Supabase / PostgreSQL)
-- Group 6 · CoSc 3311 · Addis Ababa University
-- PART 1: enums + tables. Constraints, indexes, triggers and RLS
-- policies are added in the following parts of this file.
-- =====================================================================

-- ---------- Enums ----------
create type user_role         as enum ('client', 'broker', 'owner');
create type listing_status    as enum ('available', 'reserved', 'rented');
create type stay_duration     as enum ('flexible', 'short', '6_months', '1_year_plus');
create type furnished_pref    as enum ('any', 'furnished', 'unfurnished');
create type request_status    as enum ('pending', 'discussing', 'accepted', 'declined');
create type link_status       as enum ('pending', 'accepted', 'declined');
create type notification_type as enum (
  'status_change', 'price_change', 'rental_request',
  'broker_request', 'broker_accepted', 'message'
);

-- ---------- profiles (one row per Supabase Auth user) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  full_name text not null,
  email text not null,
  phone text not null,
  phone_private boolean not null default false,
  -- client (tenant) fields
  preferred_sub_city text,
  budget_max integer,
  preferred_furnished furnished_pref default 'any',
  preferred_duration stay_duration default 'flexible',
  household_size text,
  -- broker fields (verification logic is NOT implemented in this sprint)
  license_number text,
  license_authority text,
  is_licensed_verified boolean not null default false,
  operating_sub_cities text[] not null default '{}',
  specialization text,
  allow_direct_text boolean not null default true,
  bio text,
  commission_note text,
  -- owner (landlord) fields
  owner_sub_city text,
  owner_rent_estimate integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- houses ----------
create table houses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_am text,
  description text not null,
  description_am text,
  address text not null,
  sub_city text not null,
  neighborhood text not null,
  price_monthly integer not null,
  furnished boolean not null default false,
  is_guest_house boolean not null default false,
  bedrooms integer not null default 1,
  bathrooms integer not null default 1,
  area_sqm integer not null default 60,
  stay_duration_note stay_duration not null default 'flexible',
  status listing_status not null default 'available',
  images text[] not null default '{}',
  map_lat double precision not null,
  map_lng double precision not null,
  google_maps_url text not null,
  posted_by uuid not null references profiles(id) on delete cascade,
  posted_by_role user_role not null,
  owner_client_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- house_followers ----------
create table house_followers (
  user_id uuid not null references profiles(id) on delete cascade,
  house_id uuid not null references houses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, house_id)
);

-- ---------- rental_requests ----------
create table rental_requests (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references houses(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  recipient_id uuid not null references profiles(id) on delete cascade,
  status request_status not null default 'pending',
  desired_duration text,
  move_in_date date,
  initial_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- broker_match_requests ----------
create table broker_match_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  broker_id uuid not null references profiles(id) on delete cascade,
  house_location text not null,
  expected_rent integer not null,
  is_furnished boolean not null default false,
  is_guest_house boolean not null default false,
  property_type text,
  notes text,
  status link_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- broker_owner_links (an accepted broker <-> owner relationship) ----------
create table broker_owner_links (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null references profiles(id) on delete cascade,
  owner_id uuid not null references profiles(id) on delete cascade,
  match_request_id uuid references broker_match_requests(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- messages ----------
create table messages (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null,
  sender_id uuid not null references profiles(id) on delete cascade,
  receiver_id uuid not null references profiles(id) on delete cascade,
  house_id uuid references houses(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------- notifications (table only; notification behavior comes later) ----------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type notification_type not null,
  title_en text not null,
  title_am text not null,
  body_en text not null,
  body_am text not null,
  house_id uuid references houses(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Lock everything until policies exist ----------
-- With RLS on and no policies, the public API (anon key) can read and write nothing.
alter table profiles              enable row level security;
alter table houses                enable row level security;
alter table house_followers       enable row level security;
alter table rental_requests       enable row level security;
alter table broker_match_requests enable row level security;
alter table broker_owner_links    enable row level security;
alter table messages              enable row level security;
alter table notifications         enable row level security;
-- =====================================================================
-- PART 2: constraints and indexes
-- =====================================================================

-- ---------- Constraints ----------
alter table profiles
  add constraint profiles_email_key unique (email),
  add constraint profiles_full_name_not_blank check (length(trim(full_name)) > 0),
  add constraint profiles_budget_max_nonneg check (budget_max is null or budget_max >= 0),
  add constraint profiles_owner_rent_nonneg check (owner_rent_estimate is null or owner_rent_estimate >= 0);

alter table houses
  add constraint houses_title_not_blank check (length(trim(title)) > 0),
  add constraint houses_price_positive check (price_monthly > 0),
  add constraint houses_bedrooms_min check (bedrooms >= 1),
  add constraint houses_bathrooms_min check (bathrooms >= 1),
  add constraint houses_area_positive check (area_sqm > 0),
  add constraint houses_lat_range check (map_lat between -90 and 90),
  add constraint houses_lng_range check (map_lng between -180 and 180),
  add constraint houses_poster_role check (posted_by_role in ('broker', 'owner'));

alter table rental_requests
  add constraint rental_requests_one_per_client_house unique (house_id, client_id),
  add constraint rental_requests_not_self check (client_id <> recipient_id);

alter table broker_match_requests
  add constraint broker_match_requests_one_per_pair unique (owner_id, broker_id),
  add constraint broker_match_requests_not_self check (owner_id <> broker_id),
  add constraint broker_match_requests_rent_positive check (expected_rent > 0);

alter table broker_owner_links
  add constraint broker_owner_links_one_per_pair unique (broker_id, owner_id),
  add constraint broker_owner_links_not_self check (broker_id <> owner_id);

alter table messages
  add constraint messages_body_not_blank check (length(trim(body)) > 0),
  add constraint messages_not_self check (sender_id <> receiver_id);

-- ---------- Indexes (Postgres does not index foreign keys automatically) ----------
create index idx_profiles_role                 on profiles (role);

create index idx_houses_status                 on houses (status);
create index idx_houses_sub_city               on houses (sub_city);
create index idx_houses_price                  on houses (price_monthly);
create index idx_houses_posted_by              on houses (posted_by);
create index idx_houses_owner_client           on houses (owner_client_id);

create index idx_house_followers_house         on house_followers (house_id);

create index idx_rental_requests_client        on rental_requests (client_id);
create index idx_rental_requests_recipient     on rental_requests (recipient_id);

create index idx_broker_match_requests_broker  on broker_match_requests (broker_id);

create index idx_broker_owner_links_owner      on broker_owner_links (owner_id);

create index idx_messages_thread               on messages (thread_key, created_at);
create index idx_messages_sender               on messages (sender_id);
create index idx_messages_receiver             on messages (receiver_id);

create index idx_notifications_user            on notifications (user_id, created_at desc);
-- =====================================================================
-- PART 3: triggers (updated_at, one-house owner rule, role integrity)
-- =====================================================================

-- ---------- updated_at ----------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

create trigger houses_set_updated_at
  before update on houses
  for each row execute function set_updated_at();

create trigger rental_requests_set_updated_at
  before update on rental_requests
  for each row execute function set_updated_at();

create trigger broker_match_requests_set_updated_at
  before update on broker_match_requests
  for each row execute function set_updated_at();

-- ---------- houses: poster role + one-house rule for owners ----------
create or replace function enforce_house_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  poster_role user_role;
begin
  select role into poster_role from profiles where id = new.posted_by;

  if poster_role is null or poster_role not in ('broker', 'owner') then
    raise exception 'Only brokers or house owners can post houses.';
  end if;

  -- always trust the profile, never the value sent by the client
  new.posted_by_role := poster_role;

  -- one-house rule: owners may post 1 property, brokers are unlimited
  if poster_role = 'owner' then
    perform pg_advisory_xact_lock(hashtext(new.posted_by::text));
    if exists (select 1 from houses where posted_by = new.posted_by) then
      raise exception 'House owners can only post 1 property directly. Connect with a licensed broker for additional listings.';
    end if;
  end if;

  -- a represented owner must really be an owner
  if new.owner_client_id is not null then
    if not exists (
      select 1 from profiles where id = new.owner_client_id and role = 'owner'
    ) then
      raise exception 'owner_client_id must belong to a house owner.';
    end if;
  end if;

  return new;
end;
$$;

create trigger houses_enforce_rules
  before insert on houses
  for each row execute function enforce_house_rules();

-- the poster of a house can never be changed after it is created
create or replace function lock_house_poster()
returns trigger
language plpgsql
as $$
begin
  new.posted_by := old.posted_by;
  new.posted_by_role := old.posted_by_role;
  return new;
end;
$$;

create trigger houses_lock_poster
  before update on houses
  for each row execute function lock_house_poster();

-- ---------- broker_match_requests / broker_owner_links: roles must match ----------
create or replace function enforce_broker_owner_roles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from profiles where id = new.broker_id and role = 'broker') then
    raise exception 'broker_id must belong to a broker.';
  end if;
  if not exists (select 1 from profiles where id = new.owner_id and role = 'owner') then
    raise exception 'owner_id must belong to a house owner.';
  end if;
  return new;
end;
$$;

create trigger broker_match_requests_enforce_roles
  before insert or update of broker_id, owner_id on broker_match_requests
  for each row execute function enforce_broker_owner_roles();

create trigger broker_owner_links_enforce_roles
  before insert or update of broker_id, owner_id on broker_owner_links
  for each row execute function enforce_broker_owner_roles();

-- ---------- hardening: these helper functions must not be callable from the API ----------
revoke execute on function enforce_house_rules()        from public, anon, authenticated;
revoke execute on function enforce_broker_owner_roles() from public, anon, authenticated;
-- =====================================================================
-- PART 4: Supabase Auth integration (profile is created on signup)
-- =====================================================================

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role user_role;
  v_name text;
  v_phone text;
  v_phone_private boolean;
begin
  -- invalid or missing role falls back to 'client'
  v_role := case
    when meta->>'role' in ('client', 'broker', 'owner') then (meta->>'role')::user_role
    else 'client'::user_role
  end;
  v_name := coalesce(nullif(trim(meta->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(meta->>'phone'), '');
  v_phone_private := coalesce(lower(meta->>'phone_private') = 'true', false);

  if v_role = 'client' then
    insert into profiles (
      id, role, full_name, email, phone, phone_private,
      preferred_sub_city, budget_max, preferred_furnished, preferred_duration, household_size
    ) values (
      new.id, v_role, v_name, new.email, v_phone, v_phone_private,
      nullif(trim(meta->>'preferred_sub_city'), ''),
      case when meta->>'budget_max' ~ '^[0-9]{1,9}$' then (meta->>'budget_max')::integer end,
      case when meta->>'preferred_furnished' in ('any', 'furnished', 'unfurnished')
           then (meta->>'preferred_furnished')::furnished_pref else 'any'::furnished_pref end,
      case when meta->>'preferred_duration' in ('flexible', 'short', '6_months', '1_year_plus')
           then (meta->>'preferred_duration')::stay_duration else 'flexible'::stay_duration end,
      nullif(trim(meta->>'household_size'), '')
    );

  elsif v_role = 'broker' then
    -- is_licensed_verified is never read from metadata: it always starts as false
    insert into profiles (
      id, role, full_name, email, phone, phone_private,
      license_number, license_authority, operating_sub_cities,
      specialization, allow_direct_text, bio
    ) values (
      new.id, v_role, v_name, new.email, v_phone, v_phone_private,
      nullif(trim(meta->>'license_number'), ''),
      nullif(trim(meta->>'license_authority'), ''),
      case when jsonb_typeof(meta->'operating_sub_cities') = 'array'
           then array(select jsonb_array_elements_text(meta->'operating_sub_cities'))
           else '{}'::text[] end,
      nullif(trim(meta->>'specialization'), ''),
      coalesce(lower(meta->>'allow_direct_text') <> 'false', true),
      nullif(trim(meta->>'bio'), '')
    );

  else
    insert into profiles (
      id, role, full_name, email, phone, phone_private,
      owner_sub_city, owner_rent_estimate
    ) values (
      new.id, v_role, v_name, new.email, v_phone, v_phone_private,
      nullif(trim(meta->>'owner_sub_city'), ''),
      case when meta->>'owner_rent_estimate' ~ '^[0-9]{1,9}$'
           then (meta->>'owner_rent_estimate')::integer end
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

revoke execute on function handle_new_user() from public, anon, authenticated;
-- =====================================================================
-- PART 5: RLS policies — profiles, houses, house_followers
-- =====================================================================

-- ---------- profiles: each user reads / edits only their own row ----------
create policy "profiles: read own row"
  on profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: update own row"
  on profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- No insert policy (the signup trigger creates profiles) and no delete policy.

-- Users cannot change their own id, role, email or verification flag through the API.
-- (auth.uid() is null in the SQL Editor, so an admin can still verify a broker there.)
create or replace function protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.role := old.role;
    new.email := old.email;
    new.is_licensed_verified := old.is_licensed_verified;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
  before update on profiles
  for each row execute function protect_profile_columns();

-- ---------- public_profiles: what OTHER people may see ----------
-- Intentionally runs with the view owner's rights (so it can read profiles);
-- the WHERE clause decides which rows are visible. Supabase may show a
-- "security definer view" warning for it: that is expected.
create view public_profiles as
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
  p.created_at
from profiles p
where p.role = 'broker'
   or p.id = (select auth.uid())
   or exists (select 1 from houses h where h.posted_by = p.id)
   or exists (
        select 1 from rental_requests r
        where (r.client_id = p.id and r.recipient_id = (select auth.uid()))
           or (r.recipient_id = p.id and r.client_id = (select auth.uid())))
   or exists (
        select 1 from broker_match_requests b
        where (b.owner_id = p.id and b.broker_id = (select auth.uid()))
           or (b.broker_id = p.id and b.owner_id = (select auth.uid())))
   or exists (
        select 1 from broker_owner_links l
        where (l.owner_id = p.id and l.broker_id = (select auth.uid()))
           or (l.broker_id = p.id and l.owner_id = (select auth.uid())))
   or exists (
        select 1 from messages m
        where (m.sender_id = p.id and m.receiver_id = (select auth.uid()))
           or (m.receiver_id = p.id and m.sender_id = (select auth.uid())));

grant select on public_profiles to anon, authenticated;

-- ---------- houses ----------
create policy "houses: anyone can browse"
  on houses for select to anon, authenticated
  using (true);

create policy "houses: poster can insert"
  on houses for insert to authenticated
  with check (posted_by = (select auth.uid()));

create policy "houses: poster can update"
  on houses for update to authenticated
  using (posted_by = (select auth.uid()))
  with check (posted_by = (select auth.uid()));

create policy "houses: poster can delete"
  on houses for delete to authenticated
  using (posted_by = (select auth.uid()));

-- ---------- house_followers ----------
create policy "followers: read own"
  on house_followers for select to authenticated
  using (user_id = (select auth.uid()));

create policy "followers: follow as self"
  on house_followers for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "followers: unfollow own"
  on house_followers for delete to authenticated
  using (user_id = (select auth.uid()));
  -- =====================================================================
-- PART 6: RLS policies — rental_requests, broker_match_requests,
--         broker_owner_links, messages, notifications
-- =====================================================================

-- ---------- rental_requests ----------
create policy "rental_requests: parties can read"
  on rental_requests for select to authenticated
  using (client_id = (select auth.uid()) or recipient_id = (select auth.uid()));

-- the recipient must be the real poster of the house, and a new request starts as 'pending'
create policy "rental_requests: client can create"
  on rental_requests for insert to authenticated
  with check (
    client_id = (select auth.uid())
    and status = 'pending'
    and recipient_id = (
      select h.posted_by from houses h where h.id = rental_requests.house_id
    )
  );

create policy "rental_requests: recipient can update"
  on rental_requests for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

-- the recipient may change the status only, nothing else
create or replace function lock_rental_request_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.house_id := old.house_id;
    new.client_id := old.client_id;
    new.recipient_id := old.recipient_id;
    new.desired_duration := old.desired_duration;
    new.move_in_date := old.move_in_date;
    new.initial_message := old.initial_message;
  end if;
  return new;
end;
$$;

create trigger rental_requests_lock_fields
  before update on rental_requests
  for each row execute function lock_rental_request_fields();

-- ---------- broker_match_requests ----------
create policy "broker_requests: parties can read"
  on broker_match_requests for select to authenticated
  using (owner_id = (select auth.uid()) or broker_id = (select auth.uid()));

create policy "broker_requests: owner can create"
  on broker_match_requests for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending');

create policy "broker_requests: broker can respond"
  on broker_match_requests for update to authenticated
  using (broker_id = (select auth.uid()))
  with check (broker_id = (select auth.uid()));

-- the broker may change the status only, nothing else
create or replace function lock_broker_request_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.owner_id := old.owner_id;
    new.broker_id := old.broker_id;
    new.house_location := old.house_location;
    new.expected_rent := old.expected_rent;
    new.is_furnished := old.is_furnished;
    new.is_guest_house := old.is_guest_house;
    new.property_type := old.property_type;
    new.notes := old.notes;
  end if;
  return new;
end;
$$;

create trigger broker_match_requests_lock_fields
  before update on broker_match_requests
  for each row execute function lock_broker_request_fields();

-- ---------- broker_owner_links ----------
create policy "links: parties can read"
  on broker_owner_links for select to authenticated
  using (broker_id = (select auth.uid()) or owner_id = (select auth.uid()));

-- a broker can create the link only for a request they have ACCEPTED
create policy "links: broker creates after accepting"
  on broker_owner_links for insert to authenticated
  with check (
    broker_id = (select auth.uid())
    and match_request_id is not null
    and exists (
      select 1 from broker_match_requests r
      where r.id = broker_owner_links.match_request_id
        and r.broker_id = broker_owner_links.broker_id
        and r.owner_id = broker_owner_links.owner_id
        and r.status = 'accepted'
    )
  );

create policy "links: either party can end the link"
  on broker_owner_links for delete to authenticated
  using (broker_id = (select auth.uid()) or owner_id = (select auth.uid()));

-- ---------- messages ----------
create policy "messages: read own"
  on messages for select to authenticated
  using (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()));

create policy "messages: send as self"
  on messages for insert to authenticated
  with check (sender_id = (select auth.uid()));

-- ---------- notifications (users can read / mark read / delete their own) ----------
-- No insert policy on purpose: notification behavior is not part of this sprint.
create policy "notifications: read own"
  on notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications: mark own"
  on notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications: delete own"
  on notifications for delete to authenticated
  using (user_id = (select auth.uid()));