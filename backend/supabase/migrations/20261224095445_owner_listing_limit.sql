-- Enforce the one-direct-listing limit for landlord accounts in the database.
-- The profile row lock serializes concurrent listing inserts for the same owner.
begin;

create or replace function public.enforce_owner_listing_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_role public.user_role;
  v_owner_type public.owner_type;
  v_listing_count bigint;
begin
  if tg_op = 'UPDATE' and new.posted_by is not distinct from old.posted_by then
    return new;
  end if;

  select p.role, p.owner_type
    into v_role, v_owner_type
  from public.profiles p
  where p.id = new.posted_by
  for update;

  -- Brokers (including Aron-style owner/broker profiles) are not subject
  -- to the landlord's one-direct-listing limit.
  if v_role = 'owner'::public.user_role
     and coalesce(v_owner_type, 'landlord'::public.owner_type) <> 'broker'::public.owner_type then
    select count(*)
      into v_listing_count
    from public.houses h
    where h.posted_by = new.posted_by;

    if v_listing_count >= 1 then
      raise exception 'House owners can publish one direct listing. Contact a broker to manage additional properties.';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.enforce_owner_listing_limit() from public, anon, authenticated;

drop trigger if exists houses_enforce_owner_listing_limit on public.houses;
create trigger houses_enforce_owner_listing_limit
before insert or update of posted_by on public.houses
for each row execute function public.enforce_owner_listing_limit();

commit;
