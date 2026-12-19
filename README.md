# BETE — Centralized House Rental System

BETE is a house-rental platform for Addis Ababa that helps renters discover properties and helps owners and verified brokers manage listings and rental conversations.

## What BETE includes

- Public landing page with property previews and a guided overview of the rental journey.
- Search by area and listing attributes, with advanced filters in a compact panel.
- Role-based registration for renters, property owners, and brokers.
- Authenticated listing details, property management, saved listings, and rental requests.
- Broker discovery and matching workflows.
- In-app messaging, notifications, and profile management.
- English and Amharic interface support.
- Supabase Authentication, PostgreSQL, Row Level Security, and Storage integration.

## Technology

- React 18, TypeScript, and Vite
- Tailwind CSS and lucide-react
- Supabase Auth, PostgreSQL, Realtime, and Storage

## Repository structure

```text
.
├── frontend/                 # React + Vite application
│   ├── src/
│   ├── public/
│   ├── .env.example
│   └── package.json
├── backend/
│   └── supabase/
│       ├── schema.sql
│       └── migrations/
├── .github/workflows/        # Frontend CI
└── README.md
```

## Requirements

- Node.js 22 (recommended; used by CI)
- npm
- A Supabase project

## Run locally

1. Clone the repository and enter the project:

   ```bash
   git clone https://github.com/Bete-house-rental/bete-house-rental-system.git
   cd bete-house-rental-system
   ```

2. Install frontend dependencies:

   ```bash
   cd frontend
   npm ci
   ```

3. Create `.env.local` from the example file:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env.local
   ```

   **macOS / Linux**
   ```bash
   cp .env.example .env.local
   ```

4. Set the public Supabase project values in `frontend/.env.local`:

   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-sb_publishable-key
   ```

   The legacy `VITE_SUPABASE_ANON_KEY` variable is also supported. Never put a Supabase service-role or secret key in frontend environment variables.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Run the production type-check and build:

   ```bash
   npm run build
   ```

## Supabase setup

Review `backend/supabase/SPRINT_1_2_SETUP.md` for the required schema, migration order, Auth URL configuration, and verification checklist.

**Database setup is a separate, manual step.** The frontend build does not apply SQL migrations. Do not run migrations against a shared or production project until the team has reviewed and authorized the changes.

## Validation

The GitHub Actions workflow runs `npm ci` and `npm run build` for the frontend. A passing build checks TypeScript and produces the Vite bundle; it does not prove that Auth, Row Level Security, Storage, Realtime, or live Supabase queries work end to end.

Before release, test at least:

- Guest browsing and denial of direct access to private house and profile data.
- Registration and login for each supported role.
- Email confirmation and password recovery.
- Owner listing creation, editing, and deletion permissions.
- Broker verification restrictions.
- Property photo upload and retrieval.
- Search and every advanced filter.
- Saved listings, rental requests, messaging, and notifications.
- Session restoration after refreshing and logout.

## Branch workflow

- `main` is the stable branch.
- Shared feature integration currently happens on `integration/sprint-1-2-implementation`.
- Create a focused feature branch from the integration branch, make changes there, and open a pull request back into the integration branch.
- Promote integration changes to `main` only after team review and explicit release approval.
- Do not push directly to `main`.
