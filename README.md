# Parents LMS

Parents LMS is a multilingual learning-management application for students,
teachers, and administrators. It is built with Next.js, React, TypeScript,
Tailwind CSS, and Supabase integrations.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- A Supabase project for authenticated/data-backed environments

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create a local environment file and fill in the values for your services:

   ```powershell
   Copy-Item .env.example .env
   ```

   Never commit `.env` or any real credentials. The committed
   [`.env.example`](.env.example) contains placeholders only.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server using webpack |
| `npm run build` | Create a production build |
| `npm start` | Serve a production build |
| `npm run lint` | Run ESLint |
| `npm audit` | Check installed packages for published advisories |

## Data and privacy

The `data/` directory is a local file-store used by the development fallback
implementation. Its JSON records and mock email logs are intentionally ignored
by Git because they can contain user information, submissions, or credentials.
Fresh checkouts receive seed data from the code where applicable and create
local files only when the file-store is used.

Do not use real personal information in local fixtures. Use a managed database
and a proper email provider for shared or production environments.

## Project structure

- `app/` — pages, layouts, and API routes
- `components/` — reusable UI components
- `lib/` — data access, Supabase clients, and shared utilities
- `messages/` — English and Indonesian translations
- `public/` — static assets

## Security notes

The repository was checked for common credential formats and no API-key or
private-key patterns were found in reachable commits. Older commits do contain
personal information and temporary mock passwords in historical data files;
those commits should not be treated as a clean public history. If this repository
has been shared, rotate any real credentials and use an approved Git history
rewrite before publishing it.
