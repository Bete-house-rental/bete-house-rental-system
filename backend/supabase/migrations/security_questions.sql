-- =====================================================================
-- BETE House Rental System — Migration: security_questions.sql
-- Purpose: Store predefined security questions, securely hashed answers,
--          rate-limited recovery attempts, and short-lived single-use
--          recovery tokens separately from public profiles.
-- Security: RLS is enabled on every private table with NO anon or
--           authenticated policies. Only the backend Edge Function
--           (service_role) may read or write hashes, attempts, or tokens.
-- Idempotent: Safe to run multiple times without destructive changes.
-- =====================================================================

-- 1. Predefined security question catalog (public labels only, no secrets)
create table if not exists public.security_question_catalog (
  id text primary key,
  label_en text not null,
  label_am text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.security_question_catalog (id, label_en, label_am) values
  ('first_pet', 'What was the name of your first pet?', 'የመጀመሪያ የቤት እንስሳዎ ስም ማን ነበር?'),
  ('childhood_city', 'In which city or town did you grow up?', 'ያደጉበት ከተማ የትኛው ነው?'),
  ('first_school', 'What was the name of your elementary school?', 'የአንደኛ ደረጃ ትምህርት ቤትዎ ስም ማን ነበር?'),
  ('favorite_teacher', 'What was the name of your favorite teacher?', 'የሚወዱት መምህር ስም ማን ነበር?'),
  ('mother_maiden', 'What is your mother''s maiden name (or grandfather''s name)?', 'የእናትዎ አባት ስም ማን ነው?'),
  ('childhood_street', 'What street or neighborhood did you live on as a child?', 'በልጅነትዎ የኖሩበት ሰፈር ወይም መንገድ ማን ነበር?'),
  ('first_job', 'What was your first job or workplace?', 'የመጀመሪያ ስራዎ ወይም የስራ ቦታዎ ምን ነበር?'),
  ('favorite_book', 'What is the title of your favorite book or film?', 'የሚወዱት መጽሐፍ ወይም ፊልም ርዕስ ምንድን ነው?')
on conflict (id) do nothing;

alter table public.security_question_catalog enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'security_question_catalog'
      and policyname = 'security_question_catalog: anyone can read active'
  ) then
    create policy "security_question_catalog: anyone can read active"
      on public.security_question_catalog for select to anon, authenticated
      using (is_active = true);
  end if;
end $$;

grant select on public.security_question_catalog to anon, authenticated;

-- 2. User security questions & PBKDF2-SHA256 answer hashes (separate from profiles)
create table if not exists public.user_security_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null references public.security_question_catalog(id),
  answer_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_security_questions_unique_pair unique (user_id, question_id),
  constraint user_security_questions_hash_not_blank check (length(trim(answer_hash)) > 0)
);

create index if not exists idx_user_security_questions_user
  on public.user_security_questions (user_id);

drop trigger if exists user_security_questions_set_updated_at on public.user_security_questions;

create trigger user_security_questions_set_updated_at
  before update on public.user_security_questions
  for each row execute function public.set_updated_at();

alter table public.user_security_questions enable row level security;
revoke all on public.user_security_questions from public, anon, authenticated;

-- 3. Password recovery attempt tracking (max 5 failed attempts per 15-minute window)
create table if not exists public.password_recovery_attempts (
  id uuid primary key default gen_random_uuid(),
  email_hash text not null,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);

create index if not exists idx_password_recovery_attempts_lookup
  on public.password_recovery_attempts (email_hash, attempted_at desc);

alter table public.password_recovery_attempts enable row level security;
revoke all on public.password_recovery_attempts from public, anon, authenticated;

-- 4. Short-lived, single-use recovery authorization tokens (10-minute expiry)
--    Stores ONLY the SHA-256 hash of the random token issued by the backend.
create table if not exists public.password_recovery_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email_hash text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_recovery_tokens_email
  on public.password_recovery_tokens (email_hash, expires_at desc);

alter table public.password_recovery_tokens enable row level security;
revoke all on public.password_recovery_tokens from public, anon, authenticated;

-- Atomic recovery-attempt enforcement. The Edge Function uses a service-role
-- advisory transaction lock so concurrent verification requests cannot exceed
-- the configured failure limit.
create or replace function public.record_recovery_attempt(
  p_email_hash text,
  p_succeeded boolean
)
returns table (locked boolean, remaining_attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz :=
    now() - interval '15 minutes';
  v_failures integer;
begin
  if p_email_hash is null or length(trim(p_email_hash)) = 0 then
    return query select true, 0;
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext(p_email_hash)::bigint);

  select count(*)::integer
  into v_failures
  from public.password_recovery_attempts
  where email_hash = p_email_hash
    and succeeded = false
    and attempted_at >= v_window_start;

  if p_succeeded = false and v_failures >= 5 then
    return query select true, 0;
    return;
  end if;

  insert into public.password_recovery_attempts (email_hash, succeeded)
  values (p_email_hash, p_succeeded);

  if p_succeeded then
    delete from public.password_recovery_attempts
    where email_hash = p_email_hash
      and succeeded = false;
    return query select false, 5;
  else
    select count(*)::integer
    into v_failures
    from public.password_recovery_attempts
    where email_hash = p_email_hash
      and succeeded = false
      and attempted_at >= v_window_start;

    return query select
      v_failures >= 5,
      greatest(0, 5 - v_failures);
  end if;
end;
$$;

revoke execute on function public.record_recovery_attempt(text, boolean) from public, anon, authenticated;
grant execute on function public.record_recovery_attempt(text, boolean) to service_role;
