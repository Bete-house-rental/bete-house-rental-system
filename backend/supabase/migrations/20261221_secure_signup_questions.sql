-- Secure, short-lived staging for signup security-question answers.
create table if not exists public.security_question_catalog (
  id text primary key,
  label_en text not null,
  label_am text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
-- Answers are PBKDF2-SHA256 hashes created by the Edge Function; raw answers
-- are never written to the database or auth metadata.
create table if not exists public.pending_security_question_setups (
  email_hash text not null,
  question_id text not null references public.security_question_catalog(id),
  answer_hash text not null,
  registration_nonce_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (email_hash, question_id)
);
alter table public.pending_security_question_setups enable row level security;
revoke all on public.pending_security_question_setups from public, anon, authenticated;

create table if not exists public.user_security_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null references public.security_question_catalog(id),
  answer_hash text not null,
  created_at timestamptz not null default now(),
  constraint user_security_questions_unique_pair unique (user_id, question_id)
);
alter table public.user_security_questions enable row level security;
revoke all on public.user_security_questions from public, anon, authenticated;

insert into public.security_question_catalog (id, label_en, label_am) values
 ('first_pet','What was the name of your first pet?','የመጀመሪያ የቤት እንስሳዎ ስም ማን ነበር?'),
 ('childhood_city','In which city or town did you grow up?','ያደጉበት ከተማ የትኛው ነው?'),
 ('first_school','What was the name of your elementary school?','የአንደኛ ደረጃ ትምህርት ቤትዎ ስም ማን ነበር?'),
 ('favorite_teacher','What was the name of your favorite teacher?','የሚወዱት መምህር ስም ማን ነበር?'),
 ('mother_maiden','What is your mother''s maiden name (or grandfather''s name)?','የእናትዎ አባት ስም ማን ነው?'),
 ('childhood_street','What street or neighborhood did you live on as a child?','በልጅነትዎ የኖሩበት ሰፈር ወይም መንገድ ማን ነበር?'),
 ('first_job','What was your first job or workplace?','የመጀመሪያ ስራዎ ወይም የስራ ቦታዎ ምን ነበር?'),
 ('favorite_book','What is the title of your favorite book or film?','የሚወዱት መጽሐፍ ወይም ፊልም ርዕስ ምንድን ነው?')
on conflict (id) do nothing;

alter table public.security_question_catalog enable row level security;
do $$ begin
 if not exists (select 1 from pg_policies where schemaname='public' and tablename='security_question_catalog' and policyname='security_question_catalog: active questions are public') then
  create policy "security_question_catalog: active questions are public" on public.security_question_catalog for select to anon, authenticated using (is_active = true);
 end if;
end $$;
grant select on public.security_question_catalog to anon, authenticated;
