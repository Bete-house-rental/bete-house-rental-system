# Authentication Security Review

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | backend/supabase/functions/password-recovery/index.ts | 396-421 | Registered and unregistered emails could receive distinguishable recovery questions, enabling account enumeration. | 9/10 |
| 2 | 🟡 MEDIUM | backend/supabase/functions/password-recovery/index.ts; backend/supabase/migrations/security_questions.sql | 213-240; 106-165 | Recovery failures were counted and inserted separately, allowing concurrent requests to bypass the five-attempt limit. | 9/10 |

## Resolution

- Recovery now returns the same fixed set of supported questions for every valid email.
- Registration and setup require only the supported recovery question set.
- Recovery-attempt recording uses an advisory-lock-backed RPC under the same database transaction context, and the RPC is granted only to `service_role`.
- The frontend role checks now consistently use `owner` plus `ownerType` for landlords and brokers.
- Production build and diff checks pass.

## Not Live-Tested

- No Supabase migrations or Edge Functions were deployed or modified.
- Live registration, login, session restoration, password recovery, RLS, and rate limiting require access to the Supabase project.
