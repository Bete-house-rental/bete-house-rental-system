# BETE Sprint 1 — User Guide

**Build:** `integration/sprint-1-2-implementation`  
**Audience:** Sprint 1 demonstration users  
**Data note:** Only records clearly identified as synthetic/demo data should be treated as examples. Do not contact or visit a synthetic listing.

## 1. What Sprint 1 demonstrates

Sprint 1 delivers the core rental-discovery and account workflow:

- Public landing page and property discovery.
- Tenant and Owner registration and sign-in.
- Role-aware authenticated experience.
- Property search and listing details.
- Owner listing management.
- Database-backed access controls and public/private data separation.

Email verification is intentionally excluded from the revised Sprint 1 scope. Registration and sign-in must not depend on a confirmation email.

## 2. Browse as a visitor

1. Open the BETE application.
2. Start from the public landing page.
3. Open the property search/browse experience.
4. Use the available search and filter controls to narrow listings by location and property attributes.
5. Select a property card to inspect its details.

Visitors should see only information intended for public discovery. Private contact information must remain protected according to the current access rules.

## 3. Create an account

1. Open the registration option.
2. Enter the required profile information.
3. Choose the supported account role presented by the application.
4. Complete the password and security-question fields.
5. Review the privacy notice and submit the form.

The application validates required information before account creation. A successful registration should establish a signed-in session and route the user to the experience for the selected role. Email confirmation is not part of this Sprint 1 flow.

## 4. Sign in and maintain a session

1. Open the sign-in option.
2. Enter the account email and password.
3. Submit the form.
4. Confirm that the authenticated experience matches the account role.
5. Refresh the page to confirm that the session is restored.

The Sprint 1 UAT run recorded successful sign-in and session restoration after refresh for a newly created account. Logout behavior and the full invalid-credential/role-isolation matrix still require final UAT confirmation.

## 5. Owner listing workflow

1. Sign in using an Owner account.
2. Open the owner workspace/dashboard.
3. Use the listing-creation action.
4. Complete the required property details and submit.
5. Confirm that the saved listing appears in the owner's workspace.

Listing validation includes property details and configured numeric bounds. The database enforces ownership and the direct-listing limit for landlord accounts. Broker publishing is subject to the broker-license verification state.

## 6. Property details and privacy

Open a listing to review its description, location, attributes, status, and update information. Contact details shown to a visitor may be masked or withheld; access to private information depends on the signed-in state and database policies.

## 7. Known Sprint 1 scope boundaries

- Email verification and confirmation-email delivery are out of scope.
- Notification delivery and other later-sprint capabilities should not be presented as completed Sprint 1 functionality.
- A successful frontend build is not proof of every live database, storage, or role-permission scenario.
- Full Visitor/Tenant/Owner/Broker allow/deny tests, logout verification, and responsive viewport checks remain part of final acceptance evidence.
- The Supabase Auth leaked-password-protection warning remains an external project configuration item; do not claim it has been resolved.

## 8. Local setup

For installation, environment configuration, and local development commands, follow the repository root [README](../README.md) and `backend/supabase/SPRINT_1_2_SETUP.md`. Use only the public Supabase client configuration in the frontend. Never place a service-role or secret key in frontend environment variables.

## 9. Demo checklist

- [ ] Public landing page and property browsing load.
- [ ] Search/filter controls return expected listings.
- [ ] Property detail opens and respects visitor privacy.
- [ ] New account registration succeeds without email confirmation.
- [ ] Sign-in succeeds and routes to the correct role experience.
- [ ] Refresh restores the signed-in session.
- [ ] Logout clears the session and returns to a public state.
- [ ] Owner can create and view an eligible listing.
- [ ] Non-owner listing mutations are denied by database policy.
- [ ] Test the layout at representative narrow and wide viewport widths.
