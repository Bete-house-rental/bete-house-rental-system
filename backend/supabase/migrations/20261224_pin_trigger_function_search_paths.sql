-- Pin search_path for trigger functions that use only auth.uid() and pg_catalog
-- built-ins. This prevents search_path shadowing in the exposed public schema.
begin;

alter function public.lock_broker_request_fields() set search_path = '';
alter function public.lock_house_poster() set search_path = '';
alter function public.lock_rental_request_fields() set search_path = '';
alter function public.protect_notification_fields() set search_path = '';
alter function public.protect_profile_columns() set search_path = '';
alter function public.set_updated_at() set search_path = '';

commit;
