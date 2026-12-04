# DATABASE PRODUCTION RESTORE GUIDE — ACADEMY V1

Release backup: `academy_v1_production_20261202_220704.sql.gz`  
SHA-256: `2ea12da2b7ada8f54a1664276c81bbc98541dec2379668eb65751f1d61db0f84`  
Source database: `academy_local_dev`  
This guide is for an approved production restore window. **Nothing in this guide was executed against production during Phase 09.**

---

## 1. Requirements

- MySQL **8.4.x** (the dump was created by `mysqldump 8.4.13`).
- `utf8mb4` / `utf8mb4_unicode_ci`.
- Enough disk space for the database plus the InnoDB redo/undo growth.
- A MySQL account with `CREATE`, `ALTER`, `INSERT`, `INDEX`, `REFERENCES`, `CREATE ROUTINE`, `TRIGGER`, and `EVENT` on the target database.
- The backup file and checksum, plus the 25 external public assets (28.9 MB).
- Application release compatible with migrations through `2026_12_02_000026` (Laravel 13.45 / Phase 07B).

Do not use the MySQL `root` account for the application. Do not pass passwords on the command line.

---

## 2. Verify the artifact before touching MySQL

```bash
cd /path/to/production-release
sha256sum -c academy_v1_production_20261202_220704.sql.gz.sha256
gzip -t academy_v1_production_20261202_220704.sql.gz
```

Expected:

```
academy_v1_production_20261202_220704.sql.gz: OK
```

Confirm size is **111,270 bytes** and the SHA-256 matches the value above.

---

## 3. Create the target database safely

Create a **new empty database** on the target server. Do not import into an existing populated database.

```sql
CREATE DATABASE academy_production
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Create a dedicated application user:

```sql
CREATE USER 'academy_app'@'127.0.0.1' IDENTIFIED BY '<from-secret-manager>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES,
      CREATE TEMPORARY TABLES, LOCK TABLES
  ON academy_production.* TO 'academy_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Use a client defaults file with mode `0600` instead of a password argument:

```ini
[client]
user=academy_restore
password=<from-secret-manager>
host=127.0.0.1
port=3306
```

```bash
chmod 600 /root/.my-restore.cnf
```

---

## 4. Import

The dump contains table definitions and data, but **no `CREATE DATABASE` and no `USE` statement**. It is safe to import into the explicitly selected target.

```bash
gunzip -c academy_v1_production_20261202_220704.sql.gz \
  | mysql --defaults-extra-file=/root/.my-restore.cnf academy_production
```

Expected duration on a small database: seconds; the Phase 09 isolated restore took 24.6 s on a slow NTFS/FUSE workstation, so production SSD should be faster.

If the import fails, stop. Do not re-run over a partially imported database; drop the **new empty target** and recreate it before retrying.

---

## 5. Verify the restore

### Tables and rows

```sql
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema='academy_production' AND table_type='BASE TABLE';
-- expected: 57

SELECT COUNT(*) FROM users;                 -- 150
SELECT COUNT(*) FROM courses;               -- 12
SELECT COUNT(*) FROM certificates;          -- 169
SELECT COUNT(*) FROM certificate_sequences; -- 1
SELECT COUNT(*) FROM autocad_licenses;      -- 19
SELECT COUNT(*) FROM sketchup_licenses;     -- 16
SELECT COUNT(*) FROM maxtree_licenses;      -- 22
SELECT COUNT(*) FROM tools;                 -- 3
SELECT COUNT(*) FROM tool_versions;         -- 3
SELECT COUNT(*) FROM migrations;            -- 46
```

Total rows across all 57 tables in the verified snapshot: **1,262** (including 246 session rows).

### Certificates

```sql
SELECT COUNT(*), COUNT(DISTINCT certificate_number),
       MIN(certificate_number), MAX(certificate_number)
FROM certificates;
-- 169 | 169 | LTO-2026-000101 | LTO-2026-000269

SELECT COUNT(*) FROM certificates
WHERE is_historical=1 AND claim_status='unclaimed';
-- 169

SELECT sequence_key, last_number FROM certificate_sequences;
-- global | 269
```

### Users and licenses

```sql
SELECT COUNT(*) FROM users WHERE email IS NULL OR email='';          -- 0
SELECT COUNT(*) FROM (SELECT email FROM users GROUP BY email HAVING COUNT(*)>1) x; -- 0
SELECT COUNT(*) FROM users WHERE password NOT LIKE '$2y$%';          -- 0

SELECT COUNT(*) FROM autocad_licenses l
LEFT JOIN users u ON u.id=l.user_id WHERE u.id IS NULL;              -- 0
-- repeat for sketchup_licenses and maxtree_licenses
```

### Foreign keys

```sql
SELECT COUNT(*) FROM information_schema.referential_constraints
WHERE constraint_schema='academy_production';
-- 85
```

Run an orphan query for each FK. The Phase 09 restore returned **0 orphaned rows**.

### Migration state

```bash
php artisan migrate:status
```

Expected:

```
46 migrations ran
2026_12_02_000027_add_phase07_certificate_indexes ... Pending
```

---

## 6. Apply the one pending migration separately

The SQL backup intentionally does **not** include the Phase 07 indexes. Apply only the pending migration:

```bash
php artisan migrate --force
```

This runs:

`2026_12_02_000027_add_phase07_certificate_indexes`

It adds:

- `certificates_issue_date_index (issue_date)`
- `certificates_round_id_is_active_index (round_id, is_active)`

Verify:

```sql
SHOW INDEX FROM certificates
WHERE Key_name IN ('certificates_issue_date_index',
                   'certificates_round_id_is_active_index');
```

Both should exist. If the migration fails, do not force it; capture the error and restore the pre-migration state from the release backup.

**Do not run `migrate:fresh`, seeders, or any other migration.** The release schema contains legacy drift that is not represented in migrations:

- `legacy_user_mapping` (150 rows) has no migration.
- `certificates.issue_date` is nullable in this dataset.
- `certificates.issue_date_precision` exists without a migration.

These are part of the approved data model and must be preserved.

---

## 7. Application configuration

Set these values from the secret manager (never commit them):

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=academy_production
DB_USERNAME=academy_app
DB_PASSWORD=<secret>
```

Then:

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link
```

Restart php-fpm, the Next.js service, queue workers, and the scheduler. Do not run the application with `APP_DEBUG=true`.

---

## 8. Ownership and permissions

- Application code: owned by the deploy user, readable by `www-data`.
- `storage/` and `bootstrap/cache/`: writable by `www-data` only.
- Database backup: `0700` directory / `0600` file, or encrypted media.
- MySQL data directory: `mysql:mysql`, `0700`.
- Client defaults files: `0600`, root or deploy user only.
- Contabo S3 bucket: private; credentials scoped to the bucket.

The Phase 09 requested backup path is on an NTFS/FUSE mount that enforces `0755` and ignores `chmod`. Use the secure ext4 copy:

```
/home/figo/.local/share/academy-production-release/
```

with directory mode `0700` and file mode `0600`, or move the file to encrypted media before transfer.

---

## 9. Restore external files separately

The SQL dump does **not** include uploaded files. Copy the 25 referenced assets from:

```
storage/app/public/courses/
storage/app/public/projects/
storage/app/public/Maktabat/
storage/app/public/sketchup/releases/
storage/app/public/maxtree/releases/
```

Reference manifest: `phase09_external_assets.tsv` (in the backup directory). It lists every database reference, byte size and SHA-256.

After copying:

```bash
php artisan storage:link
```

Verify that course images, project images and tool installers return 200 from the public site. Certificate PDFs are not present in this dataset; no Contabo S3 objects are required for the historical certificates yet.

---

## 10. Rollback

If the restore or migration fails:

1. Stop application traffic to the new database.
2. Point the application back to the previous database configuration.
3. If only the index migration ran, `php artisan migrate:rollback --step=1 --force`.
4. If data integrity is in doubt, restore the previous verified backup into a new database and switch the application config only after verification.
5. Never drop the previous production database until the new one has passed all smoke tests and the rollback window has closed.

Recommended switch strategy:

1. Restore into a new database (`academy_production_new`).
2. Verify counts, certificates, licenses, FKs and migrations.
3. Put the app in maintenance mode.
4. Switch `DB_DATABASE` in the environment/secret manager.
5. Clear config cache and restart services.
6. Run smoke tests.
7. Keep the old database untouched for the rollback window.

---

## 11. Do not do these

- Do not import into an existing populated database.
- Do not run `migrate:fresh`, `db:wipe`, seeders or `TRUNCATE`.
- Do not apply unrelated migrations.
- Do not alter certificate numbers, sequences, users or license rows.
- Do not copy Contabo S3 assets in this phase.
- Do not upload the unencrypted backup to external storage or a server.
- Do not commit the backup, `.env`, or credentials to Git.
