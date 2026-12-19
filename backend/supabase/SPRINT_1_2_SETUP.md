# Sprint 1 + Sprint 2 Supabase setup

Apply these scripts in order in the Supabase SQL Editor:

1. `backend/supabase/schema.sql` (only on a new project; it creates the base schema).
2. `backend/supabase/migrations/20261219_sprint_1_2_hardening.sql`.
3. `backend/supabase/migrations/20261219_property_image_storage.sql`.

Then configure Authentication → URL Configuration with the local and deployed app URLs. Enable email confirmation in Authentication → Providers → Email. Configure SMTP for reliable confirmation and password-reset delivery; the default Supabase mail service is rate-limited.

## Frontend environment

In `frontend/`, copy `.env.example` to `.env.local` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The frontend also accepts the legacy `VITE_SUPABASE_ANON_KEY` variable. Never put a Supabase secret/service-role key in the frontend or commit environment files.

## Verification checklist

- Register two separate accounts and confirm each email.
- Confirm each account receives a different Auth user UUID and profile row.
- Confirm tenant accounts cannot create or edit listings.
- Confirm owner accounts can create one listing and only edit/delete their own listing.
- Confirm a broker account cannot publish until an administrator sets `profiles.is_licensed_verified = true`.
- Confirm public browsing works while private phone numbers remain hidden.
- Follow a listing with a second account; change its status/rent and verify a persistent notification is created.
- Send a message between two accounts and verify the recipient receives a notification.
- Confirm a user can only read their own inbox and notifications.
- Test password reset using a configured redirect URL.

## Current implementation note

The original frontend context still contains local demo-state behaviour. Applying database migrations alone does not switch the frontend's authentication, listings, messages, or profile flows to Supabase. Those UI/service integrations and end-to-end tests must be completed before Sprint 1 and Sprint 2 can be considered delivered.
