# PRODUCTION READINESS — PHASE 08

Date: 2026-12-02  
Application: Landscape Technical Office Academy V1  
Stack: Laravel 13.45.0 / PHP 8.5.12 / MySQL 8.4.13 / Next.js 16.4.6 / React 19.3.0  
Scope: staging preflight, production configuration templates, migration/backup/queue/storage verification  
Not performed: deployment, DNS change, database cutover, production migration, live-data modification

---

## 1. Infrastructure inventory

| Component | Current state | Evidence / notes |
|---|---|---|
| Laravel | 13.45.0, PHP 8.5.12 | Phase 07B patched release; `composer audit` clean |
| Next.js | 16.4.6, React 19.3.0, Node 22.22.1 | Production build succeeds, 46 routes |
| MySQL | 8.4.13 (`8.4.13-0ubuntu0.26.04.2`) | Local/staging; live DB is separate and untouched |
| Redis | 7.x service running, `PONG` | PHP `redis` extension installed; available for cache/session/queue |
| Queue | `database` locally; Redis template prepared | `jobs`, `job_batches`, `failed_jobs` tables exist |
| Object storage | `contabo_s3` disk, driver defaults to `local` | No Contabo endpoint/credentials in this checkout; external S3 not tested |
| Public domain | `the-technical-office-for-landscaping-works.com` | DNS resolves to `13.140.218.18` |
| Live TLS | Let's Encrypt, CN `the-technical-office-for-landscaping-works.com` | Valid 2026-11-05 → 2027-02-03; SAN includes `www` |
| Live web server | nginx/1.31.8 | HTTPS 200; secure/HttpOnly/SameSite=lax cookies observed |
| Live frontend | Legacy non-Next page | Response contains no `_next/static` assets; Next cutover not done |
| Deployment scripts | `dev.sh`, `docker-compose.prod.yml`, `docker/app/Dockerfile`, `docker/nginx/nginx.conf` | Existing Docker assets are Laravel-only and not aligned with the Next architecture |
| Backups | `backups/*.sql` history present | New staging backup/restore verified in §4 |

### Architecture gap found

The repository's production Docker assets do not run the current frontend:

- `docker-compose.prod.yml` has **no Next.js service**.
- `docker/nginx/nginx.conf` serves Laravel at `/` and does not proxy to Next.
- `docker/app/Dockerfile` builds the Next app but copies `public/build` (legacy Vite path), not `.next`, and never starts `next`.
- The compose file bind-mounts the developer `.env` and uses MySQL 8.0.

A bare-metal nginx + php-fpm + Next + worker deployment is the safer target. Templates for that topology are in `deploy/production/`.

---

## 2. Required environment variables (no secret values)

Templates created:

- `deploy/production/env.laravel.production.example`
- `deploy/production/env.next.production.example`
- `deploy/production/nginx.academy.conf`
- `deploy/production/php.ini`
- `deploy/production/php-fpm-pool.conf`
- `deploy/production/supervisor.academy.conf`
- `deploy/production/academy-next.service`
- `deploy/production/README.md`

Key production settings:

| Group | Required |
|---|---|
| Application | `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `APP_URL=https://…`, `FRONTEND_URL=https://…` |
| Sanctum | `SANCTUM_STATEFUL_DOMAINS=<apex>,www.<apex>` |
| Session | `SESSION_DRIVER=redis`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax` |
| Database | `DB_CONNECTION=mysql`, restricted `DB_USERNAME`, secret `DB_PASSWORD` |
| Cache/queue | `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`, Redis host/password |
| Storage | `CERTIFICATE_STORAGE_DISK=contabo_s3`, `CONTABO_STORAGE_DRIVER=s3`, endpoint/bucket/key/secret |
| Verification URLs | `PUBLIC_VERIFY_BASE_URL=https://<domain>/certificates/verify` — **the UUID is appended directly, so the `/certificates/verify` prefix is mandatory** |
| Downloads | `CERTIFICATE_DOWNLOAD_TTL_MINUTES=15` |
| Proxy | `TRUSTED_PROXIES=127.0.0.1,::1` (or exact Cloudflare ranges; never `*`) |
| Logging | `LOG_STACK=daily`, `LOG_LEVEL=warning` |

`deploy/production/env.next.production.example` contains only non-secret runtime values: internal Laravel URL, BFF upload ceiling, and session lifetime.

The real `.env` files must be created on the server from the secret manager. No development secrets were copied, and no production values were written into the owner's local `.env`.

### CORS hardening applied

`config/cors.php` previously always allowed `http://localhost:3000` and `http://127.0.0.1:3000`, even in production. It now:

- allows only `FRONTEND_URL` when `APP_ENV=production`;
- adds the local Next origins only in non-production environments.

Verified:

```
local, Origin: http://localhost:3000  -> Access-Control-Allow-Origin: http://localhost:3000
local, Origin: https://evil.example   -> no Access-Control-Allow-Origin
production config                     -> ["https://academy.example"] only
```

### Production fail-fast storage guard

`AppServiceProvider` refuses to boot production when `contabo_s3` falls back to the local driver:

```
RuntimeException: Production environment does not allow local storage fallback for contabo_s3.
```

This is a useful guard; the production template sets `CONTABO_STORAGE_DRIVER=s3` and credentials.

---

## 3. Database migration procedure

### Inventory and order

- **47 migration files** in `database/migrations/`, from `0001_01_01_000000_create_users_table.php` through `2026_12_02_000027_add_phase07_certificate_indexes.php`.
- Fresh isolated database `academy_phase08_staging`: all 47 applied successfully, creating **56 tables and 264 indexes**.
- No migration failed, and `migrate:status` reports 47 ran / 0 pending.

### Phase 07 index migration

`2026_12_02_000027_add_phase07_certificate_indexes.php` adds:

- `certificates_issue_date_index (issue_date)`
- `certificates_round_id_is_active_index (round_id, is_active)`

Safety review:

- Both indexes are additive; no column or row rewrite.
- `issue_date` is nullable; existing rows index normally.
- Certificate numbers, sequences, status, users, and licenses are untouched.
- Rollback drops only these two indexes.

Upgrade-path test on a copy of the populated E2E database (155 users, 4 certificates):

| Step | Result |
|---|---|
| Start state after dropping indexes + deleting migration row | 4 certificates, sequence sum `900403`, max `LTO-2026-900001` |
| `migrate --force` | 0.67 s; both indexes created |
| Data after migration | 4 certificates, same sequence sum and number |
| `migrate:rollback --step=1` | 0.38 s; indexes dropped, data unchanged |
| Re-apply | 0.45 s; indexes restored |

### Duplicate / redundant indexes (reported, not dropped)

| Index | Assessment |
|---|---|
| `certificates_is_historical_index (is_historical)` | Prefix of `(is_historical, claim_status)`; redundant |
| `certificates_uuid_is_active_index (uuid, is_active)` | Unique `uuid` already resolves one row; low value |
| `tools_status_index (status)` | Prefix of `(status, is_visible, display_order)`; redundant |
| `certificates_is_active_index` | Low cardinality; retained because plans still use it |
| `rounds_status_index`, `certificate_requests_status_index`, `round_enrollments_status_index` | Low cardinality but used by current filters; retained |

No index was dropped in this phase.

### Production execution checklist

1. Take a full backup and verify it restores elsewhere.
2. Run `php artisan migrate:status`; confirm only the expected migration is pending.
3. Apply `php artisan migrate --force`.
4. Verify both index names exist.
5. Smoke-test admin certificate list/search and dashboard counts.
6. Record batch number and duration.
7. Roll back only `--step=1` if required; never roll back unrelated migrations.

No production migration was applied.

---

## 4. Backup and rollback procedure

### Verified test

| Step | Result |
|---|---|
| `mysqldump --single-transaction --quick --routines --triggers academy_phase08_staging` | 106 KB dump |
| Restore into `academy_phase08_restore2` | success |
| Compare users / certificates / migrations | 5 / 1 / 47 in both databases |
| Compare certificate number and PDF path | Identical (`2026-0001`, private storage path) |
| Empty-schema restore earlier | 56 tables restored in 8.5 s |

### Production backup

```bash
mysqldump --single-transaction --quick --routines --triggers \
  -h 127.0.0.1 -u academy_backup -p academy_production \
  | gzip > /secure-backups/academy_production_$(date +%Y%m%d_%H%M%S).sql.gz
```

Also back up:

- `storage/app/private` (certificate PDFs and private assets)
- `storage/app/public` / public storage mount
- the server `.env` via the secret manager
- the release artifact and `composer.lock`
- the current Next `.next` build if rollback requires it

### Rollback

1. Restore the previous release + `composer.lock`; run `composer install --no-dev --optimize-autoloader`.
2. Rebuild Next (`npm ci && npm run build`).
3. Restart php-fpm, Next, workers, scheduler.
4. If needed, `php artisan migrate:rollback --step=1 --force` for the index migration only.
5. Restore the database backup only if data integrity is in doubt.
6. Verify certificate/user/license counts against the pre-release snapshot.

---

## 5. Queue and service configuration

### PDF job

`GenerateCertificatePdfJob`:

- `$tries = 3`
- `$backoff = 5`
- `$timeout = 60`
- `failed()` writes a critical log with certificate UUID/number.
- Idempotent: skips when a PDF already exists unless `forceRegenerate`.

Queue retry policy: `retry_after` defaults to **90 s**, above the 60 s job timeout, preventing a second worker from picking up a still-running job.

### Worker template

`deploy/production/supervisor.academy.conf`:

```
php /var/www/academy/artisan queue:work --sleep=1 --tries=3 --timeout=60 --max-time=3600
numprocs=2
stopwaitsecs=90
autorestart=true
```

Queue connection comes from `.env` (Redis recommended; database supported).

Scheduler:

```cron
* * * * * www-data cd /var/www/academy && php artisan schedule:run >> /dev/null 2>&1
```

### Verified in staging

| Check | Result |
|---|---|
| Synthetic issuance via `manualEligibility` | certificate `2026-0001` created |
| Database job queued | 1 |
| `queue:work --once` | job completed in 3 s |
| Jobs / failed jobs after | 0 / 0 |
| PDF generated | `certificates/2026/<uuid>/certificate_2026-0001.pdf` |
| PDF download through BFF | 200, 3,015 bytes, valid PDF 1.3 |
| Reuse same download URL | 403 (single use enforced) |
| Signed URL host | public frontend host; token + expiry present |
| Public verification | 200 with certificate data |

### QR / verification URL

`PUBLIC_VERIFY_BASE_URL` was initially tested without the path and produced `https://host/<uuid>`. It was corrected to:

```
https://staging.example/certificates/verify
```

and the API then returned:

```
https://staging.academy.example/certificates/verify/<uuid>
```

Production must use the public HTTPS domain plus `/certificates/verify`.

---

## 6. HTTPS and trusted proxy checks

### Live domain

- DNS: `13.140.218.18`
- nginx `1.31.8`
- TLS: Let's Encrypt, valid 2026-11-05 → 2027-02-03, SAN includes apex and `www`
- Live response: 200, secure cookies (`secure; httponly; samesite=lax`)
- **Live response did not include `Strict-Transport-Security`.** The Next/nginx templates add HSTS, but the live legacy deployment currently lacks it.

### Staging TLS terminator

A local TLS proxy was used in front of Next and Laravel to test the production cookie path:

| Cookie | Attributes observed |
|---|---|
| BFF `academy_session` | `Secure; HttpOnly; SameSite=lax; Max-Age=7200` |
| Laravel `laravel-session` | `secure; httponly; samesite=lax` |

Admin API calls succeeded over HTTPS with the secure BFF cookie.

### Trusted proxies

- `TRUSTED_PROXIES` is read in `AppServiceProvider` and applied with `TrustProxies::at()`.
- Forwarded headers trusted: `X-Forwarded-For/Host/Port/Proto/Prefix`.
- Production template uses `127.0.0.1,::1`; if Cloudflare is enabled, use Cloudflare's exact ranges and firewall the origin.
- Do not use `*`.

---

## 7. Storage verification

Configuration:

- `CERTIFICATE_STORAGE_DISK=contabo_s3`
- `CONTABO_STORAGE_DRIVER=s3`
- `CONTABO_ENDPOINT`, `CONTABO_BUCKET`, scoped access key/secret
- `use_path_style_endpoint=true` is already set for Contabo compatibility

Verified locally:

| Check | Result |
|---|---|
| Disk instance | `Illuminate\Filesystem\LocalFilesystemAdapter` (local fallback in this checkout) |
| Round-trip write/read/delete under `contabo_s3` | passed |
| PDF written to private path | passed |
| Token-gated PDF stream | 200 then 403 on reuse |
| External Contabo S3 connectivity | **NOT TESTED** — no Contabo endpoint or credentials configured |

Production must verify with a harmless test object after credentials are installed:

```bash
php artisan tinker --execute="Storage::disk('contabo_s3')->put('readiness/probe.txt','ok'); echo Storage::disk('contabo_s3')->get('readiness/probe.txt'); Storage::disk('contabo_s3')->delete('readiness/probe.txt');"
```

The bucket must be private. Certificate PDFs are never served by direct object URL; Laravel streams them after token validation.

`public/storage` symlink exists locally; production must run `php artisan storage:link` once.

---

## 8. Security findings remaining

| Finding | Severity | Status / decision |
|---|---|---|
| npm development advisories: `cross-spawn` critical, `minimatch`/`typescript-eslint` moderate | Dev-only | Not in production bundle; defer to tooling upgrade |
| Live site lacks HSTS | Medium | Templates add HSTS; must be confirmed after cutover |
| Next frontend not live; legacy app still served | Release blocker (operational) | Controlled cutover required; no DNS change made |
| Contabo S3 connectivity unverified | Release blocker (operational) | Verify bucket/credentials before issuing certificates |
| Existing Docker assets do not deploy Next correctly | Medium | Use bare-metal templates or fix compose/Dockerfile before container deployment |
| `APP_DEBUG=true` in `.env.example` | Low | Production template sets false; deployment must assert it |
| CSP on Laravel still allows `unsafe-inline`/`unsafe-eval` | Low | Existing accepted residual; nonce migration later |
| Public certificate verification by sequential number discloses names | Low/Medium (privacy) | Existing accepted risk with throttling; consider extra proof/CAPTCHA |
| Dev-only CORS localhost origins | Fixed | Production now allows only `FRONTEND_URL` |

Dependency status remains clean:

- `composer audit`: **0**
- `composer audit --no-dev`: **0**
- OSV Composer: **0**
- `npm audit --omit=dev`: **0**
- Full npm audit: 8 dev-only findings (1 critical, 7 moderate)

---

## 9. Staging test results

### Environment

- Database: `academy_phase08_staging` (fresh migrations + synthetic users/course/round/tools/certificate)
- Laravel: staging profile `APP_ENV=staging`, `APP_DEBUG=false`, secure cookies, HTTPS proxy
- Next: production build on `:3020`, BFF to staging Laravel
- Runtime copy: because the repository lives on a slow NTFS/FUSE mount under heavy host I/O, the final staging PHP runtime was copied to `/tmp/opencode/academy-p8` (same release files, same database). Results below are from that ext4 runtime. No code was changed.

### Functional results

| Check | Result |
|---|---|
| Public `/up` health | 200 |
| Public catalog API | 200, staging course returned |
| Tools API | 200, 3 synthetic tools |
| Public pages `/`, `/course-list`, `/tools`, `/tools/{slug}` | 200 |
| Admin login via BFF | 200 |
| Admin overview | 200 |
| Admin certificate pagination | 200, 1,053 B (small page) |
| Student login + certificates | 200; certificate + correct verification URL |
| Public certificate verification | 200, valid |
| Certificate PDF download | 200, valid PDF; second use 403 |
| AutoCAD device-code start | 200, `verification_uri` generated from `APP_URL` |
| Queue → PDF job | 3 s, 0 failed jobs |
| Backup/restore | 106 KB, 47 migrations, 5 users, 1 certificate preserved |
| TLS cookie flags | Secure/HttpOnly/SameSite verified |
| CORS production simulation | only `FRONTEND_URL` allowed |
| Production storage guard | local fallback refused in production |

### Warm latency (staging, ext4 runtime)

| Endpoint | Median | p95 | Payload |
|---|---:|---:|---:|
| `/up` | 15.7 ms | — | health |
| BFF `/api/v1/courses` | 14.6 ms | 24.7 ms | 336 B |
| BFF `/api/v1/tools` | 17.3 ms | 23.7 ms | 2.0 KB |
| BFF certificate verification | 29.7 ms | 58.4 ms | 471 B |
| BFF admin certificates (10 rows, TLS) | 20.0 ms | 60.0 ms | 1,053 B |

Note: the original FUSE runtime produced 4–55 s responses under unrelated host I/O contention (browser cache writes saturating the NTFS mount). Those figures are **not** representative and are not used as a performance result. Production latency must be measured on the target host.

### Regression suite

| Check | Result |
|---|---|
| Full PHPUnit | **352 / 352 passed**, 1,869 assertions |
| TypeScript `tsc --noEmit` | clean |
| Next production build | compiled successfully, 46 routes, 18.1 s |
| Laravel config/route/view cache | all cached successfully, then cleared |
| Composer production install dry-run | only dev packages removed; no lock changes |
| `composer check-platform-reqs --no-dev` | all platform requirements success |
| Playwright auth | 4 / 4 passed |
| Playwright security | 8 / 8 passed (6 in batch + 2 isolated; batch hit the intentional 5/min production login throttle) |
| Playwright public site health | 5 / 6 passed; the failing check searches for a `photoshop` course that does not exist in the synthetic staging dataset. The same suite passed 6/6 in Phase 07B against the populated environment. |
| Playwright tools UI | 0 / 3 passed in the synthetic staging dataset; the spec expects production tool content (“AutoCAD Tools”, download button, long sidebar) not present in the synthetic 3-tool dataset. Tools API and all tool pages returned 200. The same spec passed 3/3 in Phase 07B against the populated environment. |
| Certificate Playwright suite | Not run against staging because the spec reads `academy_e2e_test` directly; public verification was verified via curl, student API, and the Phase 07B suite (5/5) |

No PASS is claimed for the dataset-dependent UI checks. The functional endpoints behind them pass.

---

## 10. Launch checklist and GO/NO-GO

### Pre-launch (must be complete)

- [ ] Release candidate is the tested commit; `composer.lock` matches.
- [ ] `composer audit` and `npm audit --omit=dev` clean.
- [ ] Production `.env` created from the template; all placeholders replaced via secret manager.
- [ ] `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` stable.
- [ ] `APP_URL` and `FRONTEND_URL` point to the canonical HTTPS domain.
- [ ] `SANCTUM_STATEFUL_DOMAINS` includes the real host(s) only.
- [ ] `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax`, `SESSION_ENCRYPT=true`.
- [ ] `TRUSTED_PROXIES` contains only nginx/Cloudflare addresses.
- [ ] `PUBLIC_VERIFY_BASE_URL` includes `/certificates/verify`.
- [ ] Contabo bucket is private; credentials scoped; connectivity probe passes.
- [ ] Redis reachable; queue/cache/session configured.
- [ ] Full database backup completed and restore-tested.
- [ ] Index migration reviewed and scheduled.
- [ ] Next production build and `next start` validated on the host.
- [ ] nginx template installed (public Next + internal Laravel); no direct port 8000 exposure.
- [ ] `expose_php=Off`, OPcache, upload limits, and `client_max_body_size` applied.
- [ ] TLS certificate valid for apex + `www`; HTTP→HTTPS redirect and HSTS enabled.

### Deploy window

- [ ] Put the site in maintenance mode only if required.
- [ ] `composer install --no-dev --optimize-autoloader`.
- [ ] `npm ci && npm run build` for the frontend.
- [ ] `php artisan migrate --force` (index migration only expected).
- [ ] `php artisan config:cache route:cache view:cache event:cache`.
- [ ] `php artisan storage:link`.
- [ ] Restart php-fpm, Next, queue workers; `php artisan queue:restart`.
- [ ] Exit maintenance mode.

### Post-deploy smoke

- [ ] `/up` returns 200.
- [ ] Public catalog, tools, gallery, certificate verification load.
- [ ] Admin login, certificate pagination/search, dashboard counts.
- [ ] Student login, dashboard, certificate list.
- [ ] Synthetic PDF job completes; `failed_jobs` empty.
- [ ] No 5xx for 10 minutes; p95 within the Phase 07 envelope.
- [ ] HSTS, nosniff, frame protection, and secure cookies confirmed over HTTPS.
- [ ] Certificate numbers, users, and license counts match pre-deploy snapshot.

### GO / NO-GO

**Current decision: CONDITIONAL GO for a controlled deployment.**

GO criteria met:

- Composer and production npm audits are clean.
- 352/352 tests, typecheck, and production build pass.
- Fresh migration, upgrade path, rollback, backup, and restore are verified.
- Queue → PDF → private storage → token download works.
- Secure cookies, CORS production restriction, and admin pagination are verified.
- Production configuration and service templates are prepared.

NO-GO / hold criteria still open:

1. Contabo S3 network connectivity and bucket permissions are unverified.
2. The production `.env` has not been populated (by design; secrets belong on the server).
3. The Next frontend has not been cut over; the live domain still serves the legacy page.
4. Live HSTS is absent until the new nginx/Next configuration is deployed.
5. The first production migration has not been applied (by restriction).

Close items 1–5 during the approved deployment window. No code-level blocker remains from Phase 08.

---

## Artifacts created

- `deploy/production/env.laravel.production.example`
- `deploy/production/env.next.production.example`
- `deploy/production/nginx.academy.conf`
- `deploy/production/php.ini`
- `deploy/production/php-fpm-pool.conf`
- `deploy/production/supervisor.academy.conf`
- `deploy/production/academy-next.service`
- `deploy/production/README.md`
- `PRODUCTION_READINESS_PHASE08.md`

Code change in this phase: `config/cors.php` (production no longer allows localhost origins). No deployment, DNS change, database cutover, production migration, commit, or push was performed. The owner's local `:3000`/`:8000` site remains running and its `.env` was not modified.
