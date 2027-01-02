# Operations, backup and recovery

## Monitoring

Set `ERROR_MONITORING_WEBHOOK_URL` to the team's approved error-ingestion
endpoint. Next.js request failures are forwarded by `instrumentation.ts` with
the environment, method, path and timestamp. Do not include access tokens,
passwords, request bodies, or student content in monitoring payloads.

Create alerts for:

- Any sustained 5xx rate above 1% for five minutes.
- Authentication failures above the expected baseline.
- Supabase database/storage availability failures.
- Backup jobs older than 24 hours.
- Rate-limit responses that indicate abuse or a misconfigured client.

The webhook is optional in local development; errors are written to the local
server log when it is absent.

## Backup policy

Use Supabase's managed backups and Point-in-Time Recovery for production when
the project plan supports it. Retain at least:

- Daily backups for 30 days.
- A monthly backup for 12 months.
- A pre-migration backup before every schema change.

For an independent export, run from a controlled machine with the production
database URL stored in a secret manager:

```bash
mkdir -p backups
pg_dump --format=custom --no-owner --file="backups/parents-lms-$(date -u +%Y%m%dT%H%M%SZ).dump" "$SUPABASE_DB_URL"
```

Encrypt the dump at rest, restrict access to the operations team, and verify
that the backup can be downloaded. Never commit backup files.

## Recovery drill

The target recovery objectives are RPO 24 hours for independent exports and
RTO 4 hours for a complete application/database recovery. A recovery drill must
be run quarterly:

1. Create an isolated Supabase recovery project.
2. Restore the latest managed or independent backup.
3. Apply migrations only after confirming the restored schema version.
4. Configure a temporary deployment with recovery environment variables.
5. Verify login, role isolation, course content, quiz submissions and feedback.
6. Record restore duration, missing data, operator actions and follow-up work.

Do not restore production data into development or a personal machine.

## Data handling

Student names, email addresses, progress and submissions are personal data.
Limit production access to named operators, use MFA, review service-role access
quarterly, and remove access when a person leaves. Logs and error reports must
avoid credentials and unnecessary student content. Follow the organisation's
privacy, retention and deletion obligations before purging or exporting data.

## Cost estimate

The application itself has no fixed hosting cost in this repository. A small
production deployment should budget for:

| Area | Planning assumption |
| --- | --- |
| Next.js hosting | Provider plan plus bandwidth/build usage |
| Supabase | Database, Auth, storage, egress and backup/PITR plan |
| Monitoring | Free tier initially; paid event volume as usage grows |
| Email | Supabase/provider email quotas or a transactional email provider |
| Backups | Managed retention plus encrypted independent storage |
| Domain/DNS | Annual domain registration and DNS service |

Obtain current prices from the selected providers before launch. Recalculate
monthly cost from actual active users, stored files, database size, bandwidth,
email volume and backup retention; this document is a planning model, not a
price quotation.

