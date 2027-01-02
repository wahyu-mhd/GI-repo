# Parents LMS

Parents LMS is a multilingual learning-management application for students,
teachers, and administrators. It is built with Next.js, React, TypeScript,
Tailwind CSS, and Supabase integrations.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- A Supabase project for authenticated/data-backed environments
- Supabase CLI for recreating the local database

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

## Database development

The `supabase/migrations` directory is the complete schema for a fresh
development database. It formalises profiles, courses, enrolments, learning
content, assessment records, progress, feedback, announcements, and news.

```bash
npm run db:start
npm run db:reset
npm run db:types
```

`db:reset` recreates the database and loads only synthetic records from
`supabase/seed.sql`. The seeded accounts use `@example.test` addresses and a
development-only password; change or remove them before sharing a local
environment. The service-role key is server-only and must never be exposed to
the browser.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server using webpack |
| `npm run build` | Create a production build |
| `npm start` | Serve a production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm test` | Run the unit and integration test suites once |
| `npm run test:watch` | Run Vitest in watch mode during development |
| `npm audit` | Check installed packages for published advisories |

## Development checks

Before opening a pull request, run the same checks used by CI:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The GitHub Actions workflow in [`.github/workflows/quality.yml`](.github/workflows/quality.yml)
runs these checks for pull requests and pushes to `main`. A pull request should
not be considered ready until the workflow is green.

Deployment, monitoring, backup and recovery procedures are documented in
[`docs/deployment.md`](docs/deployment.md) and
[`docs/operations.md`](docs/operations.md).

The initial MVP release checklist is in [`docs/mvp-release.md`](docs/mvp-release.md).
Current infrastructure pricing and the paid-LMS comparison are recorded in
[`docs/cost-comparison.md`](docs/cost-comparison.md); these figures must be
rechecked before purchase.

Tests live under `tests/unit` and `tests/integration` and use Vitest. Unit tests
cover deterministic domain logic; integration tests cover boundaries such as
request construction without requiring a running server or external services.

## Data and privacy

Supabase is the source of truth for identities and LMS data. Invitations and
password-recovery messages are sent by Supabase Auth; the application does not
store temporary passwords or write mock credential emails.

Do not use real personal information in local fixtures. Keep service-role keys
server-only and configure email templates and delivery in the Supabase project.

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

## Known limitations

- The migration is the source of truth for new environments; an existing
  hosted Supabase project should be inspected and migrated with a reviewed
  deployment plan before applying it.
- Supabase CLI and Docker are required for the local database commands.
