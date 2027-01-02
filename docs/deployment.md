# Deployment and environment runbook

This application is designed to run as a Next.js deployment backed by Supabase.
The application runtime and database are separate environments: development must
use a non-production Supabase project, and production must use its own project
and credentials.

## Production configuration

1. Create a production Supabase project and enable Auth email delivery.
2. Apply every file in `supabase/migrations` using the Supabase CLI or the
   reviewed SQL editor migration workflow.
3. Configure the hosting project with the values in `.env.production.example`.
   `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never be prefixed with
   `NEXT_PUBLIC_`.
4. Set the Supabase Auth site URL to `APP_BASE_URL` and add the password-reset
   callback URL: `${APP_BASE_URL}/en/auth/update-password`.
5. Deploy with `npm ci` followed by `npm run build`. The checked-in
   `vercel.json` provides a Vercel-compatible deployment baseline.
6. Run a smoke test for login, logout, password recovery, student course access,
   teacher editing, quiz submission, and superuser administration.

## Environment separation

- `.env.development.example` is for a development Supabase project only.
- `.env.production.example` is a template; real values belong in the hosting
  provider's encrypted environment store.
- Never copy production data into local fixtures or `supabase/seed.sql`.
- Rotate the service-role key if it is ever printed, committed, or shared.

## Release procedure

1. Merge only after the quality workflow is green.
2. Review pending Supabase migrations and take a backup before schema changes.
3. Deploy to a preview environment and run the smoke test.
4. Deploy production during the agreed maintenance window.
5. Verify the health checklist and monitor errors for 30 minutes.
6. If the smoke test fails, roll back the hosting deployment and follow the
   database recovery procedure before attempting another migration.

## Security headers and limits

`next.config.ts` sets baseline browser security headers. `middleware.ts` applies
short-window request limits to API routes and a stricter limit to Auth routes.
The limiter is intentionally conservative and in-process; it is not a substitute
for a distributed edge/WAF limit on a multi-instance production deployment.
Configure the hosting provider or an edge gateway with a shared per-IP limit,
bot protection, and alerting before public launch.

