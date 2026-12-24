-- Require usable contact phones for new profiles and for every new listing.
-- NOT VALID preserves legacy rows while enforcing the rule on future writes.
begin;

alter table public.profiles
  add constraint profiles_phone_not_blank
  check (nullif(trim(phone), '') is not null)
  not valid;

create or replace function public.require_house_owner_phone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_phone text;
begin
  select p.phone
    into v_phone
  from public.profiles p
  where p.id = new.posted_by;

  if nullif(trim(v_phone), '') is null then
    raise exception 'Add a contact phone number to your owner profile before publishing a listing.';
  end if;

  return new;
end;
$function$;

revoke all on function public.require_house_owner_phone() from public, anon, authenticated;

drop trigger if exists houses_require_owner_phone on public.houses;
create trigger houses_require_owner_phone
before insert or update of posted_by on public.houses
for each row execute function public.require_house_owner_phone();

commit;
