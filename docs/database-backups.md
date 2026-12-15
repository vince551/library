# AMG Library database backups

The repository includes a scheduled GitHub Actions workflow at
`.github/workflows/database-backup.yml`. It takes a PostgreSQL 18 custom-format
dump of the Neon database, encrypts it with age before upload, stores it in a
private Cloudflare R2 bucket, verifies the uploaded object with `head-object`,
and removes objects older than 30 days.

## Required GitHub Actions secrets

Add these under **GitHub → vince551/library → Settings → Secrets and variables
→ Actions → New repository secret**:

| Secret | Value |
| --- | --- |
| `NEON_DATABASE_URL` | Neon production connection string, including `sslmode=require`. Use the direct (non-pooled) connection string for dump/restore. |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 S3 access key ID |
| `R2_SECRET_ACCESS_KEY` | R2 S3 secret access key |
| `R2_BUCKET` | Name of the private R2 bucket |
| `BACKUP_AGE_RECIPIENT` | Age public recipient (starts with `age1...`) |

Create a private R2 bucket named `amg-library-backups` (or use another name and
set that exact value in `R2_BUCKET`). Do not enable public access or publish
the bucket URL. Create an R2 API token limited to Object Read & Write for this
bucket only.

## Encryption key

Generate an age key pair on a trusted computer with the age utility:

```sh
age-keygen -pq -o amg-library-backup-key.txt
```

Use age v1.4.0 or later. The `-pq` flag generates a post-quantum key pair: the private key begins with `AGE-SECRET-KEY-PQ-1` and the public recipient begins with `age1pq1`. The backup workflow installs age v1.4.0, which supports these recipients natively. Store only the public recipient
in the GitHub secret `BACKUP_AGE_RECIPIENT`. Keep the private key offline in
at least two secure locations. Never commit or upload the private key to GitHub
or R2. Without it, encrypted backups cannot be restored.

## Schedule and retention

The workflow runs daily at 02:00 UTC (05:00 East Africa Time) and can also be
started manually from the repository's Actions tab. It retains the latest 30
days of successful backup objects. GitHub Actions must be enabled for the
repository. GitHub scheduled workflows can be delayed during high load, so
check the Actions history and configure failure notifications.

## Restore procedure

1. Download the desired `.dump.age` object from the private R2 bucket.
2. Decrypt it on a trusted machine: `age -d -i amg-library-backup-key.txt backup.dump.age > backup.dump`.
3. Restore first into a **separate Neon recovery branch/database**, never directly
   over production: `pg_restore --no-owner --no-acl --clean --if-exists --dbname="$RECOVERY_DATABASE_URL" backup.dump`.
4. Verify the restored schema, members, books, copies, borrowing records and
   eBook metadata before considering any production recovery.

This workflow backs up the Neon PostgreSQL database only. Private eBook file
objects currently live in Supabase Storage and require a separate object-storage
backup plan; they are not included in this database dump.

## Operational checks

After configuring the six secrets, open **Actions → Encrypted Neon database
backup → Run workflow**. Confirm the run succeeds and that the encrypted object
appears under `amg-library/` in R2. Perform a restore drill into a disposable
recovery branch before relying on the process for disaster recovery.
