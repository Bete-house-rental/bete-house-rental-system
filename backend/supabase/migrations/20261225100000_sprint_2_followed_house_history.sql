-- Sprint 2 US-15: retain a tenant's followed-listing record after owner deletion.
-- This table intentionally has no FK to houses: the history must survive deletion.
begin;

create table if not exists public.house_follow_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_house_id uuid not null,
  title text not null,
  title_am text,
  price_monthly integer not null,
  status text not null,
  sub_city text,
  neighborhood text,
  removed_at timestamptz not null default now(),
  unique (user_id, original_house_id, removed_at)
);

create index if not exists house_follow_history_user_removed_idx
  on public.house_follow_history (user_id, removed_at desc);

alter table public.house_follow_history enable row level security;
grant select, delete on table public.house_follow_history to authenticated;

drop policy if exists "Users can read their own followed-house history" on public.house_follow_history;
create policy "Users can read their own followed-house history"
  on public.house_follow_history for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can dismiss their own followed-house history" on public.house_follow_history;
create policy "Users can dismiss their own followed-house history"
  on public.house_follow_history for delete to authenticated
  using (user_id = auth.uid());

create or replace function public.archive_followed_house_before_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.house_follow_history
    (user_id, original_house_id, title, title_am, price_monthly, status, sub_city, neighborhood)
  select hf.user_id, old.id, old.title, old.title_am, old.price_monthly,
         old.status::text, old.sub_city, old.neighborhood
  from public.house_followers hf
  where hf.house_id = old.id
  on conflict (user_id, original_house_id, removed_at) do nothing;

  return old;
end;
$$;

drop trigger if exists houses_archive_followers_before_delete on public.houses;
create trigger houses_archive_followers_before_delete
before delete on public.houses
for each row execute function public.archive_followed_house_before_delete();

commit;
