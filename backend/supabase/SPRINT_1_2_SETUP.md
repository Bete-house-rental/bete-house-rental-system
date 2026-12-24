# Sprint 1 + Sprint 2 Supabase setup

Apply these scripts in order in the Supabase SQL Editor:

### Existing Aron BETE project

The existing Aron project already has its own schema, `owner_type` account model, profile trigger, RLS policies, security tables, and data. **Do not run `backend/supabase/schema.sql` against it**; that file is only for creating a brand-new database and uses a different account-role model. Keep the existing `profiles.role = 'owner'` plus `profiles.owner_type = 'landlord' | 'broker'` structure. The frontend normalizes broker profiles at the data boundary.

For the existing project, run only these additive/hardening migrations in order:

1. `backend/supabase/migrations/20261219_sprint_1_2_hardening.sql` (owner-type-aware listing permissions and notification triggers).
2. `backend/supabase/migrations/20261219_property_image_storage.sql`.
3. `backend/supabase/migrations/20261219_public_homepage_previews.sql` (grants anonymous users only the preview columns and hides public broker/owner profiles).
4. `backend/supabase/migrations/20261221_arons_security_hardening.sql` (locks trigger-only notification functions out of the API and ensures the preview view runs with caller permissions).
5. `backend/supabase/migrations/20261221_secure_signup_questions.sql` (creates the public question catalog plus private pending and completed answer-hash tables; raw answers are never stored).
6. `backend/supabase/migrations/20261221_public_broker_profiles.sql` (creates the authenticated broker/profile directory view).
7. `backend/supabase/migrations/20261224_public_search_preview_fields.sql` (adds the non-sensitive fields required by guest search and excludes rented listings from public previews).
8. `backend/supabase/migrations/20261224_house_numeric_bounds.sql` (enforces Sprint 1 rent, bedroom, bathroom, and area bounds in PostgreSQL).
9. `backend/supabase/migrations/20261224_public_profiles_invoker_safe.sql` and `backend/supabase/migrations/20261224_public_profiles_private_rpc.sql` (replace the broad SECURITY DEFINER profile view with an invoker view backed by a narrowly scoped helper in the non-exposed `private` schema).
10. `backend/supabase/migrations/20261224_profile_phone_required.sql` (enforces a non-blank phone for new profiles and blocks listings from profiles without a usable contact phone).
11. `backend/supabase/migrations/20261224_pin_trigger_function_search_paths.sql` (pins search_path on the remaining profile/listing trigger functions).
12. `backend/supabase/migrations/20261224_public_house_details.sql` and `backend/supabase/migrations/20261224_public_house_previews_private_rpc.sql` (expose safe full public listing details and owner name/role while keeping phone/email/owner UUID private).

After applying the migration, deploy `backend/supabase/functions/security-question-setup/index.ts` as the `security-question-setup` Supabase Edge Function. Keep `SUPABASE_SERVICE_ROLE_KEY` configured only as an Edge Function secret. New registrations stage PBKDF2-SHA256 answer hashes before account creation; with email confirmation disabled, Supabase returns an authenticated session immediately and the function associates the hashes with that authenticated user. The app does not allow a newly registered account through the sign-in flow until this security setup completes.


### Other Supabase projects

These compatibility migrations target Aron's existing `owner_type` schema. Do not apply them to a fresh project created from the generic `schema.sql`; that baseline still uses a separate `broker` role and must be aligned to the `owner_type` model first. This guide covers the existing Aron project only.

Then configure Authentication → URL Configuration with the local and deployed app URLs. **Disable Confirm email** in Authentication → Providers → Email. Email verification is explicitly out of scope: do not configure confirmation SMTP, confirmation links, or resend-confirmation flows. Password-reset email remains a separate optional account-recovery feature and requires a valid redirect URL and mail delivery configuration if used.

## Frontend environment

In `frontend/`, copy `.env.example` to `.env.local` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The frontend also accepts the legacy `VITE_SUPABASE_ANON_KEY` variable. Never put a Supabase secret/service-role key in the frontend or commit environment files.

## Verification checklist

- Register two separate accounts; each registration should return an active session immediately without email confirmation.
- Confirm each account receives a different Auth user UUID and profile row.
- Confirm tenant accounts cannot create or edit listings.
- Confirm owner accounts can create one listing and only edit/delete their own listing.
- Confirm a broker account cannot publish until an administrator sets `profiles.is_licensed_verified = true`.
- As an anonymous visitor, confirm `public_house_previews` returns only images, sub-city, monthly rent, basic house type, furnished flag, duration, status, and listing ID.
- As an anonymous visitor, confirm direct SELECT access to `houses` and `public_profiles` is denied.
- As an authenticated user, confirm full house details and authorized profiles remain available.
- Follow a listing with a second account; change its status/rent and verify a persistent notification is created.
- Send a message between two accounts and verify the recipient receives a notification.
- Confirm a user can only read their own inbox and notifications.
- Test password reset using a configured redirect URL.

## Application integration status

The frontend now uses Supabase Auth and database-backed services for account registration/login, password recovery, property browsing and management, photo uploads, saved listings, rental requests, broker matching, messaging, profile edits, notifications, and realtime refreshes. The public homepage reads house previews from the restricted `public_house_previews` view; full listing details and broker profiles are loaded only for authenticated users. Search and advanced filters are executed against Supabase.

The frontend build is checked by the GitHub Actions workflow in `.github/workflows/frontend-ci.yml`. A successful build confirms TypeScript compilation and the Vite production bundle; it does not replace end-to-end testing against the team's Supabase project.

The SQL scripts above are still a separate setup step. They have not been run automatically by this code branch. Complete the verification checklist after the database and Auth redirect URLs are configured.
