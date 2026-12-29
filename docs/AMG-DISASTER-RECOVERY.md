# AMG Library disaster recovery

This guide covers recovery of the production data and the private e-book files. It does not promise zero downtime: the production frontend, API and Neon database still have separate hosting dependencies.

## What is protected

- Neon PostgreSQL: daily custom-format `pg_dump`, encrypted with age, uploaded to the private Filebase bucket under `database/`.
- Supabase Storage: daily archive of the private `amg-library-files` bucket, encrypted with age, uploaded under `supabase-storage/`.
- Live file mirror: the daily mirror copies Supabase objects to the private Filebase bucket using their original object keys. It is additive and verifies object sizes.
- Retention: encrypted backup objects older than 14 days are pruned separately under the two backup prefixes. The live mirror is not pruned by this job.

The mirror is a copy of the file objects, not a replacement for the database. The database contains the catalogue metadata and the object keys that connect records to files.

## Required recovery material

Keep these outside GitHub and outside the repository:

1. The age **secret/private key** corresponding to the `BACKUP_AGE_RECIPIENT` public key.
2. Filebase S3 access credentials.
3. A fresh Neon PostgreSQL connection string for the replacement database.
4. A Supabase project URL and service-role key if restoring files into a replacement Supabase project.
5. Render environment values, including the JWT signing secret and Filebase settings.

Never paste secrets into issues, pull requests, chat messages, or source files. Losing the age private key makes encrypted database and Storage archives unrecoverable.

## If Supabase Storage is unavailable but the API and Neon are healthy

After the Filebase storage integration is deployed and the Render Filebase variables are set:

- Existing e-book and cover reads try Supabase first and fall back to Filebase.
- New uploads are written to both providers when possible; one successful provider is sufficient.
- If Supabase is down, Filebase serves existing mirrored objects and accepts new objects.
- The database remains the source of catalogue and member records.

Check the Render API health endpoint and confirm the Filebase environment variables are present before relying on this path.

## Restore the Neon database

1. Create a replacement Neon project/database and obtain its connection string.
2. Download the newest object under `database/` from the private Filebase bucket.
3. Decrypt it locally with the matching age private key, for example:

   ```sh
   age --decrypt -i /secure/path/backup-key.txt -o amg-library.dump amg-library-YYYY-MM-DDTHH-MM-SSZ.dump.age
   ```

4. Restore into the empty replacement database:

   ```sh
   pg_restore --dbname="$DATABASE_URL" --no-owner --no-acl amg-library.dump
   ```

5. Verify core tables and row counts before changing the Render `DATABASE_URL`.

Do not restore over the live database without a separately verified snapshot and an explicit maintenance plan.

## Restore Supabase Storage

1. Create the private `amg-library-files` bucket in the replacement Supabase project.
2. Download the newest object under `supabase-storage/`.
3. Decrypt it using the matching age private key:

   ```sh
   age --decrypt -i /secure/path/backup-key.txt -o storage.tar.gz amg-library-supabase-storage-YYYY-MM-DDTHH-MM-SSZ.tar.gz.age
   ```

4. Extract the archive into a temporary directory and upload each object to the same relative key in the private bucket. Preserve content types where available.
5. Verify object counts and sizes. Then update the Render Supabase URL, service-role key and bucket variables.

If Supabase cannot be restored immediately, the Filebase mirror can continue serving objects once the Filebase runtime integration is deployed and configured.

## If the API or frontend host fails

Storage backups alone do not replace the application servers:

- Frontend: redeploy the repository to a replacement static host and set its API base/proxy configuration.
- API: deploy the `server` application to a replacement Node.js host, set its environment variables, and point it at the restored Neon database.
- DNS: update the relevant domain records only after the replacement frontend and API health checks pass.

The current deployment still has single-provider dependencies on Vercel (frontend), Render (API) and Neon (primary database). Separate hot failover for those services is a later resilience phase.

## Recovery validation

After restoring:

- Confirm `/api/health` returns HTTP 200.
- Sign in with a test account and confirm member/catalogue data.
- Open several e-books and covers, including a file that exists only in the Filebase mirror.
- Upload a small test e-book and confirm it is saved in both configured providers.
- Check borrowing, attendance and administrative workflows before reopening the site to members.
