-- Sprint 2: enforce the listing status transition rule at the database boundary.
-- The UI maps persisted status 'rented' to the user-facing label 'Occupied'.
begin;

create or replace function public.enforce_house_status_transition()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.status = 'rented' and new.status = 'reserved' then
    raise exception 'An occupied listing cannot transition directly to reserved. Set it to available first.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists houses_validate_status_transition on public.houses;
create trigger houses_validate_status_transition
before update of status on public.houses
for each row
when (old.status is distinct from new.status)
execute function public.enforce_house_status_transition();

commit;
