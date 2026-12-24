-- Sprint 2: emit one durable alert for a listing update or removal.
-- A single UPDATE changing both status and price produces one combined notification.
begin;

create or replace function public.notify_house_watchers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_type notification_type;
  v_title_en text;
  v_title_am text;
  v_body_en text;
  v_body_am text;
  v_status_changed boolean;
  v_price_changed boolean;
begin
  v_status_changed := new.status is distinct from old.status;
  v_price_changed := new.price_monthly is distinct from old.price_monthly;

  if not v_status_changed and not v_price_changed then
    return new;
  end if;

  v_type := case when v_status_changed then 'status_change'::notification_type else 'price_change'::notification_type end;
  v_title_en := 'A saved house was updated';
  v_title_am := 'የተከታተሉት ቤት ተዘምኗል';
  v_body_en := new.title || ': ';
  v_body_am := coalesce(new.title_am, new.title) || ': ';

  if v_status_changed then
    v_body_en := v_body_en || 'status changed from ' || old.status::text || ' to ' || new.status::text;
    v_body_am := v_body_am || 'ሁኔታው ተቀይሯል';
  end if;
  if v_status_changed and v_price_changed then
    v_body_en := v_body_en || '; ';
    v_body_am := v_body_am || '፣ ';
  end if;
  if v_price_changed then
    v_body_en := v_body_en || 'monthly rent changed from ' || old.price_monthly::text || ' to ' || new.price_monthly::text || ' ETB';
    v_body_am := v_body_am || 'ወርሃዊ ኪራይ ከ' || old.price_monthly::text || ' ወደ ' || new.price_monthly::text || ' ተቀይሯል';
  end if;
  v_body_en := v_body_en || '.';
  v_body_am := v_body_am || '።';

  insert into public.notifications (user_id, type, title_en, title_am, body_en, body_am, house_id)
  select distinct recipients.user_id, v_type, v_title_en, v_title_am, v_body_en, v_body_am, new.id
  from (
    select hf.user_id from public.house_followers hf where hf.house_id = new.id
    union
    select rr.client_id from public.rental_requests rr where rr.house_id = new.id
  ) recipients
  where recipients.user_id <> auth.uid();
  return new;
end;
$$;

create or replace function public.notify_house_removed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_body_en text;
  v_body_am text;
begin
  v_body_en := old.title || ' was removed by the owner.';
  v_body_am := coalesce(old.title_am, old.title) || ' በባለቤቱ ተወግዷል።';

  insert into public.notifications (user_id, type, title_en, title_am, body_en, body_am, house_id)
  select distinct recipients.user_id,
    'status_change'::notification_type,
    'A followed house was removed',
    'የተከታተሉት ቤት ተወግዷል',
    v_body_en,
    v_body_am,
    old.id
  from (
    select hf.user_id from public.house_followers hf where hf.house_id = old.id
    union
    select rr.client_id from public.rental_requests rr where rr.house_id = old.id
  ) recipients
  where recipients.user_id <> auth.uid();
  return old;
end;
$$;

drop trigger if exists houses_notify_removed on public.houses;
create trigger houses_notify_removed
before delete on public.houses
for each row execute function public.notify_house_removed();

commit;
