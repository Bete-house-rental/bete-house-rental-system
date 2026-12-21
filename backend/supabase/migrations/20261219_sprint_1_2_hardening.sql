-- BETE Sprint 1 + Sprint 2 production hardening
-- Apply AFTER backend/supabase/schema.sql in the Supabase SQL editor.
begin;

-- Authenticated users may browse public broker profiles and profiles connected
-- to listings/requests through the existing public_profiles view.
grant select on public_profiles to authenticated;

-- Only approved brokers may create new listings. Existing listings remain
-- editable/deletable by their owner even if verification status changes.
drop policy if exists "houses: poster can insert" on houses;
create policy "houses: verified broker or owner can insert"
  on houses for insert to authenticated
  with check (
    posted_by = (select auth.uid())
    and exists (
      select 1 from profiles p
      where p.id = (select auth.uid())
        and p.role = 'owner'
        and (
          p.owner_type = 'landlord'
          or (p.owner_type = 'broker' and p.is_licensed_verified = true)
        )
    )
  );

-- Restrict listing updates/deletes to the original poster. Owners can manage
-- their listing portfolio; the original poster id is protected by trigger.
drop policy if exists "houses: poster can update" on houses;
create policy "houses: poster can update"
  on houses for update to authenticated
  using (posted_by = (select auth.uid()))
  with check (posted_by = (select auth.uid()));

-- Ensure notifications can only be marked read, not reassigned or rewritten.
create or replace function protect_notification_fields()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.user_id := old.user_id;
    new.type := old.type;
    new.title_en := old.title_en;
    new.title_am := old.title_am;
    new.body_en := old.body_en;
    new.body_am := old.body_am;
    new.house_id := old.house_id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
drop trigger if exists notifications_protect_fields on notifications;
create trigger notifications_protect_fields
before update on notifications for each row
execute function protect_notification_fields();

-- Notify followers and rental-request participants after a listing's rent or
-- availability changes. Notifications are persistent and delivered via RLS.
create or replace function notify_house_watchers()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  v_type notification_type;
  v_title_en text;
  v_title_am text;
  v_body_en text;
  v_body_am text;
begin
  if new.status is distinct from old.status then
    v_type := 'status_change';
    v_title_en := 'House status updated';
    v_title_am := 'የቤት ሁኔታ ተቀይሯል';
    v_body_en := new.title || ' is now ' || new.status::text || '.';
    v_body_am := (coalesce(new.title_am, new.title) || ' ሁኔታው ተቀይሯል።');
  elsif new.price_monthly is distinct from old.price_monthly then
    v_type := 'price_change';
    v_title_en := 'House rent updated';
    v_title_am := 'የቤት ኪራይ ተቀይሯል';
    v_body_en := new.title || ' rent changed to ' || new.price_monthly::text || ' ETB/month.';
    v_body_am := coalesce(new.title_am, new.title) || ' ኪራይ ተቀይሯል።';
  else
    return new;
  end if;

  insert into notifications (user_id, type, title_en, title_am, body_en, body_am, house_id)
  select distinct recipients.user_id, v_type, v_title_en, v_title_am, v_body_en, v_body_am, new.id
  from (
    select hf.user_id from house_followers hf where hf.house_id = new.id
    union
    select rr.client_id from rental_requests rr where rr.house_id = new.id
  ) recipients
  where recipients.user_id <> auth.uid()
  on conflict do nothing;
  return new;
end;
$$;
drop trigger if exists houses_notify_watchers on houses;
create trigger houses_notify_watchers
after update of status, price_monthly on houses
for each row execute function notify_house_watchers();

-- Persist a notification whenever a chat message is sent.
create or replace function notify_message_recipient()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  sender_name text;
begin
  select full_name into sender_name from profiles where id = new.sender_id;
  insert into notifications (user_id, type, title_en, title_am, body_en, body_am, house_id)
  values (
    new.receiver_id, 'message',
    'New message from ' || coalesce(sender_name, 'a user'),
    'አዲስ መልእክት',
    left(new.body, 160),
    left(new.body, 160),
    new.house_id
  );
  return new;
end;
$$;
drop trigger if exists messages_notify_recipient on messages;
create trigger messages_notify_recipient
after insert on messages for each row
execute function notify_message_recipient();

-- Notify the listing poster about incoming rental requests.
create or replace function notify_rental_request_recipient()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  client_name text;
  house_title text;
begin
  select full_name into client_name from profiles where id = new.client_id;
  select title into house_title from houses where id = new.house_id;
  insert into notifications (user_id, type, title_en, title_am, body_en, body_am, house_id)
  values (
    new.recipient_id, 'rental_request',
    'New rental request from ' || coalesce(client_name, 'a tenant'),
    'አዲስ የኪራይ ጥያቄ',
    coalesce(client_name, 'A tenant') || ' is interested in ' || coalesce(house_title, 'your listing') || '.',
    coalesce(house_title, 'ቤት') || ' ላይ አዲስ የኪራይ ጥያቄ አለ።',
    new.house_id
  );
  return new;
end;
$$;
drop trigger if exists rental_requests_notify_recipient on rental_requests;
create trigger rental_requests_notify_recipient
after insert on rental_requests for each row
execute function notify_rental_request_recipient();

-- Notify the selected broker when a house owner requests representation.
create or replace function notify_broker_request_created()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  owner_name text;
begin
  select full_name into owner_name from profiles where id = new.owner_id;
  insert into notifications (user_id, type, title_en, title_am, body_en, body_am)
  values (
    new.broker_id, 'broker_request',
    'New representation request from ' || coalesce(owner_name, 'a house owner'),
    'አዲስ የደላላ ውክልና ጥያቄ',
    coalesce(owner_name, 'A house owner') || ' wants you to represent a property in ' || new.house_location || '.',
    coalesce(owner_name, 'የቤት ባለቤት') || ' በ' || new.house_location || ' ያለ ቤት እንዲወክሉ ጠይቀዋል።'
  );
  return new;
end;
$$;
drop trigger if exists broker_requests_notify_broker on broker_match_requests;
create trigger broker_requests_notify_broker
after insert on broker_match_requests for each row
execute function notify_broker_request_created();

-- Notify owner when broker accepts/declines representation.
create or replace function notify_broker_request_response()
returns trigger language plpgsql security definer
set search_path = public as $$
declare
  broker_name text;
begin
  if old.status is not distinct from new.status then return new; end if;
  select full_name into broker_name from profiles where id = new.broker_id;
  insert into notifications (user_id, type, title_en, title_am, body_en, body_am)
  values (
    new.owner_id,
    case when new.status = 'accepted' then 'broker_accepted' else 'broker_request' end,
    coalesce(broker_name, 'Broker') || case when new.status = 'accepted' then ' accepted your request' else ' responded to your request' end,
    'የደላላ ጥያቄ ምላሽ',
    'Your broker representation request is now ' || new.status::text || '.',
    'የደላላ ጥያቄዎ ሁኔታ ተቀይሯል።'
  );
  return new;
end;
$$;
drop trigger if exists broker_requests_notify_owner on broker_match_requests;
create trigger broker_requests_notify_owner
after update of status on broker_match_requests for each row
execute function notify_broker_request_response();

-- These functions are trigger entry points, not API RPCs. Trigger execution does not
-- require callers to have EXECUTE permission, so keep them off the exposed API surface.
revoke execute on function notify_house_watchers() from public, anon, authenticated;
revoke execute on function notify_message_recipient() from public, anon, authenticated;
revoke execute on function notify_rental_request_recipient() from public, anon, authenticated;
revoke execute on function notify_broker_request_created() from public, anon, authenticated;
revoke execute on function notify_broker_request_response() from public, anon, authenticated;

-- Realtime updates for inbox, notifications and listing changes.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then alter publication supabase_realtime add table public.messages; end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then alter publication supabase_realtime add table public.notifications; end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'houses'
  ) then alter publication supabase_realtime add table public.houses; end if;
end $$;

commit;
