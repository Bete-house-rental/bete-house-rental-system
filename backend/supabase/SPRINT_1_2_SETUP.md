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

## Application integration status

The frontend now uses Supabase Auth and database-backed services for account registration/login, password recovery, property browsing and management, photo uploads, saved listings, rental requests, broker matching, messaging, profile edits, notifications, and realtime refreshes.

The frontend build is checked by the GitHub Actions workflow in `.github/workflows/frontend-ci.yml`. A successful build confirms TypeScript compilation and the Vite production bundle; it does not replace end-to-end testing against the team's Supabase project.

The SQL scripts above are still a separate setup step. They have not been run automatically by this code branch. Complete the verification checklist after the database and Auth redirect URLs are configured.
