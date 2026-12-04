# Production Deployment Runbook — Phase 08

This directory contains **templates only**. Nothing here was installed, deployed, or applied to a live server. Adapt paths, domain, and service names to the host, then obtain owner approval before running any command on production.

## Target architecture

```
Internet
  │  HTTPS (443)
  ▼
nginx  ──►  Next.js 16 (127.0.0.1:3000, BFF + UI)
              │  /api/*  (adds HttpOnly session cookie)
              ▼
           Laravel 13 (127.0.0.1:8000, never public)
              ├── MySQL 8.4
              ├── Redis (cache/session/queue)
              └── Contabo S3 (private certificate PDFs)
```

- The browser never talks to Laravel directly.
- Public certificate downloads use short-lived token URLs on the public HTTPS origin.
- The queue worker generates PDFs and talks to Contabo S3; it does not serve HTTP.
- The scheduler runs every minute for Laravel scheduled tasks.

## 1. Preflight (before the release window)

- [ ] Confirm the target commit is the tested release candidate and `composer.lock` matches.
- [ ] `composer audit` and `npm audit --omit=dev` are clean on the release candidate.
- [ ] Database backup completed and restore tested on a non-production database.
- [ ] `.env` created from `env.laravel.production.example`; all placeholders replaced via the secret manager.
- [ ] `templet/.env.production` created from `env.next.production.example`.
- [ ] `APP_KEY` present and stable; do **not** regenerate on an existing deployment.
- [ ] `APP_DEBUG=false`, `APP_ENV=production`, HTTPS URLs, and cookie flags verified.
- [ ] DNS and TLS certificates already valid; no DNS change is part of this runbook.
- [ ] Contabo bucket exists, is private, and credentials are scoped to that bucket.
- [ ] Redis reachable from the application host.
- [ ] MySQL user has only the privileges required by Laravel (no `GRANT`/`FILE`).
- [ ] Disk space available for release artifacts, logs, and storage.

## 2. Build and install (server, approval required)

```bash
# Paths are examples; adjust to the actual release directory.
cd /var/www/academy

# 1. Put the site in maintenance mode only if the release plan requires it.
php artisan down --retry=60 || true

# 2. Install production PHP dependencies exactly from the lock file.
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction

# 3. Build the Next.js frontend.
cd templet
npm ci
npm run build
cd ..

# 4. Run additive migrations (see section 3).
php artisan migrate --force

# 5. Rebuild framework caches.
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# 6. Ensure the public storage link exists (idempotent).
php artisan storage:link

# 7. Restart long-running processes so they load the new code.
sudo systemctl restart php8.5-fpm
sudo systemctl restart academy-next
sudo supervisorctl restart academy-worker:*
php artisan queue:restart

# 8. Leave maintenance mode.
php artisan up
```

Do not run `migrate:fresh`, `db:wipe`, or seeders on production.

## 3. Database migration procedure

The Phase 07 index migration is additive:

`database/migrations/2026_12_02_000027_add_phase07_certificate_indexes.php`

It adds:

- `certificates_issue_date_index (issue_date)`
- `certificates_round_id_is_active_index (round_id, is_active)`

Procedure:

1. Take a full backup (section 4).
2. Verify no unexpected pending migrations:
   ```bash
   php artisan migrate:status
   ```
3. Apply:
   ```bash
   php artisan migrate --force
   ```
4. Verify indexes:
   ```sql
   SHOW INDEX FROM certificates
   WHERE Key_name IN ('certificates_issue_date_index', 'certificates_round_id_is_active_index');
   ```
5. Smoke-test admin certificate pagination and dashboard counts.
6. Record the migration batch and duration.

Safety notes:

- `issue_date` is nullable in the schema; the index is valid for existing rows.
- The composite index is additive and does not rewrite certificate data.
- No certificate number, sequence, or license row is modified.
- On the staging copy, the migration took **0.67 s** on 4 certificates; the fresh full schema applied all 47 migrations successfully.
- Rollback of this single step drops only the two indexes and preserved all rows in testing.

Emergency rollback of the index migration:

```bash
php artisan migrate:rollback --step=1 --force
```

Do not roll back unrelated migrations.

## 4. Backup and restore procedure

Backup (example; use the real database/user and a secure backup location):

```bash
mysqldump --single-transaction --quick --routines --triggers \
  -h 127.0.0.1 -u academy_backup -p academy_production \
  | gzip > /secure-backups/academy_production_$(date +%Y%m%d_%H%M%S).sql.gz
```

Also back up:

- `storage/app/private` (certificate PDFs, private assets)
- `storage/app/public` and the public storage mount/symlink
- `templet/.next` only if the release artifact strategy requires it (normally rebuild)
- the deployed `.env` via the secret manager (never into git)
- `composer.lock` and the release commit identifier

Restore test (never against production):

```bash
gunzip -c /secure-backups/academy_production_YYYYMMDD_HHMMSS.sql.gz \
  | mysql -h 127.0.0.1 -u academy_restore -p academy_restore_test
```

Verify table count, row counts for `users`, `certificates`, `certificate_requests`, and a known certificate number. Phase 08 restored a 95 KB staging dump into a separate database in **8.5 s**, with 56 tables in both source and restore.

Rollback:

1. Restore the previous release artifact and its `composer.lock`.
2. `composer install --no-dev --optimize-autoloader`.
3. Rebuild Next and restart php-fpm, Next, worker, and scheduler.
4. Restore the database only if the forward migration cannot be rolled back safely.
5. Re-run the health and certificate smoke checks.

## 5. Queue, scheduler, and PDF storage

Worker template: `supervisor.academy.conf`

- `queue:work --sleep=1 --tries=3 --timeout=60 --max-time=3600`
- `retry_after` defaults to 90 s; the worker timeout is 60 s, so a timed-out job is retried before the queue considers it abandoned.
- `GenerateCertificatePdfJob` has `$tries=3`, `$backoff=5`, `$timeout=60`.
- Failed jobs land in `failed_jobs` and are visible to supervisors at `/api/v1/admin/queue/failed-jobs`.
- `queue:restart` after every deploy so workers load new code.
- Run at least two worker processes; scale with queue depth.

Scheduler (cron):

```cron
* * * * * www-data cd /var/www/academy && php artisan schedule:run >> /dev/null 2>&1
```

Storage:

- `CERTIFICATE_STORAGE_DISK=contabo_s3`
- `CONTABO_STORAGE_DRIVER=s3`
- `CONTABO_ENDPOINT=https://eu2.contabostorage.com` (use the bucket's actual region)
- `CONTABO_BUCKET`, `CONTABO_ACCESS_KEY_ID`, `CONTABO_SECRET_ACCESS_KEY`
- Bucket must be private; PDFs are streamed by Laravel after token validation.
- `PUBLIC_VERIFY_BASE_URL` must be the **full prefix**:
  `https://the-technical-office-for-landscaping-works.com/certificates/verify`
  (the certificate UUID is appended directly).
- Phase 08 verified the queue → PDF → private disk → token download path on a local staging disk. **Contabo S3 network connectivity was not tested** because no Contabo endpoint/credentials are configured in this checkout.

## 6. HTTPS and trusted proxies

- Terminate TLS at nginx with the Let's Encrypt certificate.
- Redirect HTTP to HTTPS.
- Pass `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`, and `X-Forwarded-Port`.
- Set `TRUSTED_PROXIES` to the exact proxy addresses. Never `*`.
- `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax`.
- If Cloudflare is enabled, include Cloudflare's published ranges in `TRUSTED_PROXIES` and keep the origin firewalled to Cloudflare only.
- `expose_php=Off` is set in `php.ini`; the Laravel middleware also removes `X-Powered-By`.
- HSTS is emitted by both nginx and the Next production headers.

Phase 08 verified over a local TLS terminator:

- BFF cookie: `Secure; HttpOnly; SameSite=lax; Max-Age=7200`.
- Laravel session cookie: `secure; httponly; samesite=lax`.
- Admin API worked with the secure cookie over HTTPS.

## 7. Health checks after release

```bash
curl -fsS https://__DOMAIN__/up
curl -fsS https://__DOMAIN__/api/v1/courses | head -c 200
curl -fsSI https://__DOMAIN__/ | grep -Ei 'strict-transport|x-content-type|x-frame|permissions-policy'
```

- [ ] `/up` returns 200.
- [ ] Public catalog and tools render.
- [ ] Certificate verification page works with a known certificate.
- [ ] Admin login and certificate pagination/search work.
- [ ] Student dashboard and certificate list load.
- [ ] Queue worker is running; `failed_jobs` is empty or triaged.
- [ ] A synthetic PDF job completes in staging; do not issue real certificates for testing.
- [ ] No 5xx in nginx/PHP/Next logs for 10 minutes.
- [ ] Response p95 within the Phase 07 envelope (public reads < 300 ms warm).

## 8. Known architecture gaps in the current repository

These do **not** block a bare-metal nginx/php-fpm deployment using the templates above, but must be resolved before relying on the existing Docker assets:

1. `docker-compose.prod.yml` has **no Next.js service**. It runs Laravel + nginx only.
2. `docker/nginx/nginx.conf` serves Laravel at `/`; it does not proxy to Next. It also hardcodes the production domain.
3. `docker/app/Dockerfile` builds the Next app but copies `public/build` (a legacy Vite path) into Laravel's public root; it does not copy `.next` or run `next start`.
4. `docker-compose.prod.yml` mounts the developer `.env` into the container; production secrets should be injected, not bind-mounted from the repo.
5. The compose file uses MySQL 8.0 while staging/audit use MySQL 8.4; standardize before deploying containers.
6. The live domain currently returns a non-Next page (no `_next/static` assets), so the Phase 08 Next deployment has **not** been cut over. No DNS or deployment change was made.

Until the Docker assets are corrected, use the bare-metal service templates (`nginx.academy.conf`, `php-fpm-pool.conf`, `supervisor.academy.conf`, `academy-next.service`) with the env templates.

## 9. Rollback summary

1. Restore previous release + `composer.lock`.
2. `composer install --no-dev --optimize-autoloader`.
3. Rebuild Next (`npm ci && npm run build`).
4. Restart php-fpm, Next, workers, scheduler.
5. If the new migration must be undone: `php artisan migrate:rollback --step=1 --force`.
6. If data integrity is in doubt: restore the pre-release backup and re-run smoke tests.
7. Confirm certificate numbers, users, and license rows match the pre-release counts.
