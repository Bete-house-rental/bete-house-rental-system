# BETE — Centralized House Rental System

BETE is a web platform for the Addis Ababa rental market. It brings tenants, landlords, and brokers together through property listings, search and filtering, role-based access, and Supabase-powered data services.

## Technology

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS
- **Icons:** lucide-react
- **Backend services:** Supabase
- **Database:** PostgreSQL

## Repository structure

```text
.
├── frontend/                 # React + Vite application
│   ├── src/
│   ├── public/               # Static assets, if present
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   └── supabase/
│       └── schema.sql        # Database schema
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 18 or later
- npm
- A Supabase project

## Local setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Bete-house-rental/bete-house-rental-system.git
   cd bete-house-rental-system
   ```

2. Move into the frontend directory and install dependencies:

   ```bash
   cd frontend
   npm install
   ```

3. Create your local environment file:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux**
   ```bash
   cp .env.example .env
   ```

4. Add your Supabase project URL and anon/public key to `.env`:

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Create a production build when needed:

   ```bash
   npm run build
   ```

## Supabase setup

The database schema is maintained in `backend/supabase/schema.sql`. Configure a Supabase project, review and apply the schema in the Supabase SQL Editor, and use that project's URL and anon/public key in the frontend environment file.

Never commit a real `.env` file or service-role key. The committed `.env.example` contains placeholders only.

## Branching and collaboration

- `main` is the stable branch.
- `develop` is the shared integration branch.
- Create a separate feature branch for each task, for example `feature/property-search`.
- Open pull requests from feature branches into `develop`.
- After review and testing, promote the integration branch to `main`.
- Do not push feature work directly to `main`.

## Available scripts

Run these commands from `frontend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
