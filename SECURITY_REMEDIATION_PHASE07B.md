# SECURITY DEPENDENCY REMEDIATION — PHASE 07B

Date: 2026-12-02  
Scope: targeted Composer security patch for the Academy V1 stack (Laravel 13 / PHP 8.5)  
Environment: local development checkout; isolated E2E database `academy_e2e_test` for Playwright  
Not performed: deployment, production migration, database reset, seeder run, commit, push, PR

---

## 1. Final verdict

**GO for the dependency/release gate.**

- Composer audit: **0 advisories** (production and full dependency sets).
- OSV-Scanner on `composer.lock`: **0 vulnerable Composer packages**.
- npm production audit (`--omit=dev`): **0 vulnerabilities**.
- Full PHPUnit: **352 / 352 passed**, 1,869 assertions.
- TypeScript: clean. Next.js production build: successful.
- Critical Playwright flows: certificates, auth, security, public health, and tools all pass on the isolated E2E environment. Two dataset-dependent checks are documented in §5.4.

The remaining npm advisories are **development-only** tooling and are not part of the production bundle. Deployment still requires the production configuration checklist in §6; no production values were written to local files.

---

## 2. Exact dependency versions

### 2.1 Security-relevant packages

| Package | Before | After | Target | Status |
|---|---|---|---|---|
| `laravel/framework` | v13.24.0 | **v13.45.0** | ≥ 13.40.0 | Met |
| `symfony/http-foundation` | v7.4.15 | **v7.4.25** | ≥ 7.4.25 | Met |
| `symfony/http-kernel` | v7.4.15 | **v7.4.25** | ≥ 7.4.25 | Met |
| `symfony/yaml` | v7.4.15 | **v7.4.25** | ≥ 7.4.25 | Met |
| `symfony/routing` | v7.4.15 | **v7.4.24** | latest 7.4.x | Met (7.4.25 does not exist for this component) |
| `symfony/mailer` | v7.4.15 | **v7.4.24** | latest 7.4.x | Met |
| `symfony/mime` | v7.4.15 | **v7.4.24** | latest 7.4.x | Met |
| `symfony/console` | v7.4.15 | **v7.4.24** | latest 7.4.x | Met |
| `symfony/process` | v7.4.13 | **v7.4.24** | latest 7.4.x | Met |
| `phpseclib/phpseclib` | 3.0.56 | **3.0.59** | ≥ 3.0.59 | Met |
| `league/commonmark` | 2.9.0 | **2.10.11** | ≥ 2.10.2 | Met |
| `league/flysystem` | 3.35.2 | **3.36.0** | ≥ 3.35.3 | Met |
| `symfony/polyfill-*` | various | 1.43/1.44 | latest 1.x | Met |
| `symfony/*` major branch | 7.4 | **7.4** | keep 7.4 | No Symfony 8 packages installed |

`phpseclib` was deliberately moved to **3.0.59**, not 3.0.58, because GHSA-q4pw-cp3q-jxmp still affects 3.0.58.

### 2.2 Update shape

- `composer.json` is **unchanged**. No direct dependency constraints were added or removed.
- `composer.lock` updated: **60 packages upgraded, 1 added (`symfony/polyfill-time`), 0 removed**.
- All Symfony components stayed on the **7.4** branch; the temporary `--with` constraints prevented Composer from selecting Symfony 8.
- `brick/math` was held at **0.18.0** and `guzzlehttp/uri-template` at **1.0.11** to avoid unnecessary major transitive jumps (both are allowed by Laravel 13.45).
- PHP platform constraint remains `8.5.0`; installed runtime is PHP 8.5.12.

Notable transitive upgrades: `guzzlehttp/guzzle` 7.15.2 → 7.17.2, `monolog/monolog` 3.10.0 → 3.13.0, `nesbot/carbon` 3.13.1 → 3.15.2, `ramsey/uuid` 4.9.3 → 4.10.0, `league/uri` 7.8.1 → 7.10.1.

---

## 3. Security advisories resolved

`composer audit` before remediation: **29 advisories across 9 packages**.

| Package | Advisories before | After |
|---|---:|---:|
| `laravel/framework` | 4 (1 critical, 1 medium, 2 low) | 0 |
| `league/commonmark` | 6 (5 high, 1 medium) | 0 |
| `symfony/http-foundation` | 6 | 0 |
| `symfony/routing` | 3 | 0 |
| `symfony/yaml` | 2 (1 high) | 0 |
| `symfony/http-kernel` | 2 | 0 |
| `symfony/mailer` | 2 | 0 |
| `symfony/mime` | 1 (medium) | 0 |
| `phpseclib/phpseclib` | 2 | 0 |
| `league/flysystem` | 1 (low) | 0 |
| **Total** | **29** | **0** |

The critical Laravel TokenGuard advisory (`GHSA-f9x3-7vq9-cph6` / `PKSA-b41t-wbzk-9q51`) was already unreachable because the app defines only the `web` session guard and authenticates APIs through Sanctum. It is now also patched at the package level.

Verification commands and results:

```
composer audit                 -> No security vulnerability advisories found.
composer audit --no-dev        -> No security vulnerability advisories found.
osv-scanner 2.7.1 composer.lock -> 0 vulnerable Composer packages
```

---

## 4. Remaining vulnerabilities

| Scope | Remaining | Assessment |
|---|---|---|
| Composer production | **0** | None |
| Composer development | **0** | None flagged |
| npm production (`--omit=dev`) | **0** | Production bundle clean |
| npm development | **8** (1 critical, 7 moderate) | `cross-spawn` 7.0.6 (Windows command injection), `minimatch` (ReDoS/escape), `typescript-eslint` chain. These are build/lint tools, not shipped to users. Defer to a tooling-only upgrade; no production exposure. |

OSV-Scanner confirms the npm findings are limited to `templet/package-lock.json` dev packages (`cross-spawn`, `minimatch`). No Composer findings remain.

This report does **not** claim the system is vulnerability-free. It confirms that all currently published advisories affecting the installed Composer packages are resolved as of 2026-12-02; new advisories can appear at any time.

---

## 5. Regression testing

### 5.1 Backend

| Suite | Result |
|---|---|
| Full PHPUnit | **352 / 352 passed**, 1,869 assertions (14.9 s) |
| Certificate issuance, verification, historical claiming, download grants, admin/student authorization | Included in the 352 |
| AutoCAD / SketchUp / Maxtree licensing and auth | Included in the 352; targeted run of 118 certificate/auth/licensing tests passed |

Commands:

```
php artisan test
php artisan test tests/Feature/CertificateManagementTest.php \
  tests/Feature/CertificateEligibilityWorkflowTest.php \
  tests/Feature/TodCertificateRegressionTest.php \
  tests/Feature/AdminAutocadLicenseTest.php \
  tests/Feature/AdminSketchupLicenseTest.php \
  tests/Feature/AdminMaxtreeLicenseTest.php \
  tests/Feature/SketchupAuthTest.php \
  tests/Feature/AdminNavigationAuthorizationTest.php \
  tests/Feature/Phase04AAuthorizationRemediationTest.php \
  tests/Unit/MaxtreeLicenseTest.php
```

### 5.2 Frontend build

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | compiled successfully; 46 routes generated |
| `composer validate --strict` | valid |
| `composer install --dry-run` | lock file installable, nothing to change |

### 5.3 Playwright — isolated E2E environment

The E2E suite expects `academy_e2e_test` and a backend pointed at it. An isolated API (`:8050`) and production Next build (`:3010`) were used; the owner's `:3000`/`:8000` site was not used for writes.

| Spec | Result |
|---|---|
| `e2e/public/certificates.spec.ts` | **5 / 5 passed** (guest gating, public number lookup, unknown number, QR UUID verification, eligible-student section) |
| `e2e/auth/auth.spec.ts` | **4 / 4 passed** (supervisor, student, invalid credentials, logout invalidation) |
| `e2e/security/security.spec.ts` | **8 / 8 passed** (guest/student admin rejection, BFF 403, import/audit restrictions, HttpOnly/SameSite, logout token reuse, CSRF origin) |
| `e2e/security/authorization-boundaries.spec.ts` | **8 passed + queue test passed on isolated rerun** (session boundaries, synthetic admin cleanup, queue supervisor-only) |
| `e2e/tools/tools-public.spec.ts` | **3 / 3 passed** |
| `e2e/public/site-health.spec.ts` (local site) | **6 / 6 passed** after backend restart |

### 5.4 Dataset-dependent checks not counted as passes

These are fixture limitations, not code failures:

1. `e2e/security/security.spec.ts` hardcodes an “unassigned course” UUID that does not exist in the current E2E database (one course only), so the API correctly returns **404** instead of the expected **403**. The equivalent authorization rule is covered by `test_course_scoped_admin_authorization_and_no_numeric_id_leaks` and the new pagination scoping test.
2. `e2e/security/authorization-boundaries.spec.ts` cannot find a second course to use as “unassigned” for the same reason.
3. `e2e/security/cad-device-oauth.spec.ts` hardcodes `http://localhost:3000` and fixture users that do not exist in the local development database, so login returns 422 before the device flow starts. The CAD/SketchUp/Maxtree flows are covered by the passing feature tests.
4. `e2e/public/public.spec.ts` expects a `3ds-max` tool detail page; neither the local nor the E2E dataset contains that tool (only `autocad`, `maxtree`, `sketchup`). The first two tool pages and the tools hub render correctly.

No production data was seeded or modified to make these pass.

---

## 6. Admin certificate pagination verification

The Phase 07 optimization is preserved and now guarded by a new feature test, `test_admin_certificate_pagination_search_filtering_and_course_scoping` (27 assertions).

Verified behavior:

| Requirement | Verification |
|---|---|
| All records accessible through pages | 15 certificates: page 1 = 10 rows, page 2 = 5 rows, `meta.last_page = 2`, `meta.total = 15` |
| Search covers the whole dataset | “Student Alpha 01” is the oldest record on page 2; searching from page 1 returns it (`meta.total = 1`) |
| Filtering works with pagination | `round_uuid` filter returns 3 records before pagination |
| Course-admin authorization | Course Admin A sees only 12 course-A records, Course Admin B only 3 course-B records |
| No private/internal identifiers | `uuid` present; `id`, `user_id`, `course_id`, `round_id` absent |
| Response-size improvement not regressed | 10-row page is asserted `< 50 KB`; Phase 07 measured 9.4 KB |
| Public responses remain minimal | Public verification tests pass; no internal IDs exposed |

---

## 7. Production configuration checklist

This checklist is prepared for the eventual deployment. **No production values were written to local `.env` files, and no production migration was applied.**

### 7.1 Application

- [ ] `APP_ENV=production`
- [ ] `APP_DEBUG=false` (fail the release if not false)
- [ ] `APP_KEY` set and stable (never regenerate on an existing deployment)
- [ ] `APP_URL=https://<production-host>`
- [ ] `FRONTEND_URL=https://<production-host>`
- [ ] `LOG_LEVEL=warning` (or `error`), `LOG_CHANNEL=stack`
- [ ] `SESSION_DRIVER=database` or `redis` (not `file` for multi-node)
- [ ] `CACHE_STORE=redis` or `database`; run `php artisan config:cache route:cache view:cache`
- [ ] `QUEUE_CONNECTION=database` or `redis`; `DB_QUEUE_RETRY_AFTER` > worker timeout

### 7.2 Security and cookies

- [ ] `SESSION_SECURE_COOKIE=true`
- [ ] `SESSION_HTTP_ONLY=true` (default true)
- [ ] `SESSION_SAME_SITE=lax` (or `strict` if the flows allow)
- [ ] `SANCTUM_STATEFUL_DOMAINS=<production-host>` (no localhost entries)
- [ ] HTTPS enforced at the edge and origin; HSTS already emitted by the app
- [ ] `TRUSTED_PROXIES` set to the exact Cloudflare/load-balancer IP ranges; never `*`
- [ ] `expose_php=Off` in `php.ini`
- [ ] PHP 8.5.x patched to the latest security release (audited on 8.5.12)
- [ ] OPcache enabled with `opcache.validate_timestamps=0` after deploy
- [ ] `APP_DEBUG` and stack traces verified off with a deliberate 500 in staging

### 7.3 Database and storage

- [ ] Apply migration `2026_12_02_000027_add_phase07_certificate_indexes` in a maintenance window
- [ ] Verify `certificates_issue_date_index` and `certificates_round_id_is_active_index` exist
- [ ] `php artisan migrate --force` reports no pending migrations
- [ ] Database backup taken immediately before migration, with a tested restore path
- [ ] Certificate PDFs and uploaded project files backed up (object storage or `storage/app`)
- [ ] Historical certificate numbers and license records untouched; no sequence reset

### 7.4 Queue and operations

- [ ] Supervisor/systemd worker: `php artisan queue:work --sleep=1 --tries=3 --timeout=60`
- [ ] Worker restarted on every deploy (`queue:restart`)
- [ ] Failed-job monitoring enabled; `/api/v1/admin/queue/failed-jobs` reachable by supervisors
- [ ] Scheduler cron: `* * * * * php artisan schedule:run`
- [ ] Health endpoint `/up` monitored
- [ ] Log aggregation and alerting configured
- [ ] Rollback plan: previous release artifact + `composer.lock` + database backup

### 7.5 Post-deploy smoke

- [ ] Public catalog, tools, gallery, and certificate verification load
- [ ] Student login, dashboard, certificate claim/download
- [ ] Admin login, certificate pagination/search, course management
- [ ] CAD/SketchUp/Maxtree device flow on HTTPS
- [ ] Response headers present (`nosniff`, `X-Frame-Options`, HSTS, CSP)
- [ ] `composer audit` and `npm audit --omit=dev` run in CI on the release commit

---

## 8. Files changed

| File | Change |
|---|---|
| `composer.lock` | 60 packages upgraded, 1 polyfill added; no removals |
| `tests/Feature/CertificateManagementTest.php` | Added pagination/search/filter/scoping/payload-size regression test |
| `bootstrap/cache/services.php` | Regenerated by Composer package discovery (generated cache, not source) |

`composer.json` was **not** modified. No application logic, routes, policies, certificates, licenses, or historical data were changed in this phase.

---

## 9. Final recommendation

**GO** for the security dependency gate:

- All 29 Composer advisories resolved; 0 remain.
- Laravel 13.45, Symfony 7.4.25/7.4.24, phpseclib 3.0.59, commonmark 2.10.11, flysystem 3.36.0 installed.
- No Symfony 8 or other major framework jump.
- 352/352 tests, clean typecheck, successful production build, and critical E2E flows pass.
- Admin certificate pagination/search/filtering/authorization verified with a payload-size guard.

The release remains **conditional on completing the production configuration checklist in §7**; that is a deployment activity, not a code blocker.
