# Phase 11B — Privilege Escalation Verification & Secure Production Release Preparation

**Date:** 2026-12-16  
**Scope:** Verify the reported production privilege-escalation risk, reproduce the weakness in isolation, validate Spatie/legacy role compatibility, validate migrations on a disposable data copy, prepare the read-only production incident audit and controlled release procedure, and rerun regression/security verification.

**Constraints honored:** No production database access/writes, no production migrations, no deployment, no commit or push, no account deletion or role changes. Local fixes and isolated test databases only.

---

## 1. Root-Cause Evidence

### 1.1 Paths inspected

Every path capable of changing user privileges or authentication state was reviewed:

| Path | Pre-fix behavior | Post-fix / verification |
|---|---|---|
| Registration (`POST /api/v1/auth/register`) | Explicit field whitelist with `is_admin => false`; extra role/status fields ignored even at `HEAD` | `forceCreate` with explicit false defaults; extra `is_admin`, `roles`, `permissions`, `is_active` payload ignored; synthetic test passes |
| Profile update (`PUT /api/v1/auth/profile`) | Manual assignments only (`name`, password, official English name) | Same whitelist; privilege fields ignored; test passes |
| Admin user management (`/api/v1/admin/users/*`) | Supervisor-gated, but role updates passed through `$user->update($validated)` and `User::$fillable` contained role columns | Active Global Supervisor only; profile fields use `Arr::only`; privileges use explicit `setPrivilegeFlags()`; audit log retained |
| Google OAuth callback | Service not routed; did not reject disabled accounts or protect existing `google_id` | Hardened service rejects inactive accounts, preserves matching linked ID, rejects mismatch; explicit safe defaults |
| Password reset | Changed password only; allowed inactive accounts; did not revoke tokens | Rejects inactive accounts; revokes tokens on successful reset; does not alter roles |
| Sanctum token creation | Browser token issued wildcard `['*']` abilities, which satisfy plugin ability checks | Browser tokens scoped to `['academy:web']`; plugin tokens scoped separately; browser token denied plugin status endpoint |
| Role assignment | No role-assignment endpoint; Spatie absent before Phase 11; legacy fields were mass-assignable | Spatie roles strictly mirrored from server-side flags; no request can write flags/roles; Spatie Gate override disabled; tampering test passes |
| Legacy APIs | Legacy `/admin/users/{user}/*-license` required only any admin; unused `AdminUserController` methods were unguarded | Legacy license routes require `SupervisorMiddleware`; unused admin methods require active Global Supervisor; direct calls tested |
| Direct model updates | `is_admin`, `is_supervisor`, `can_manage_tools`, `is_active`, lock columns were fillable | Removed from `$fillable`; direct `User::create()`/`User::update()` with privilege fields ignored; model fill/update tests pass |
| Bulk updates/services | `UserService::createUser()` passed array directly to `User::create()`; `RoundService` mass-assigned `is_supervisor`; seeders used role fields in updateOrCreate | `UserService`/`AuthService` explicit allowlists; `RoundService` uses `setPrivilegeFlags()`; seeders use trusted `forceFill()`/`setPrivilegeFlags()` |
| Client-side session cache | `sessionStorage` cached profile could set `loading=false` and briefly render admin shell before `/api/auth/me` returned | Auth context keeps `loading=true` until server profile check; delayed-auth Playwright test proves admin shell never renders from forged cache |
| Migration rollback | Backfill `down()` deleted all `User` role/pivot rows, risking broad loss of unrelated role data | `down()` deletes only seeded roles/permissions; FK cascades remove pivots; rollback/reapply verified on disposable copy |

### 1.2 Reproduction attempt and result

- The **confirmed weakness class** is user privilege mass assignment:
  - At pre-Phase-11 `HEAD` (`59c6b7c`), `User::$fillable` included `is_admin`, `is_supervisor`, `can_manage_tools`, `is_active`, and English-name lock columns.
  - Legacy/unrouted helper `UserService::createUser(array $data)` called `User::create($data)` directly.
  - In an isolated PHPUnit test (`SecurityHardeningPrivilegeTest::test_legacy_fillable_surface_reproduces_mass_assignment_while_patched_model_blocks_it`), a synthetic legacy model fixture restoring the old fillable surface accepted `is_admin => true` / `is_supervisor => true`, while the patched `User` model with the same payload produced `is_admin = false`, `is_supervisor = false`, `can_manage_tools = false`. This reproduces the weakness class safely without touching production.
- **Exact owner-reported public-HTTP exploit was not reproduced from available repository evidence.** In the reviewed `HEAD` commit, the public registration and profile endpoints already used explicit field whitelists; no routed public endpoint was found that passed raw request arrays into the fillable privilege columns. The previously known implicit-supervisor promotion bug was fixed earlier in commit `09b18a8`.
- **Therefore the production incident cause is not conclusively established from source alone.** Possible production-specific causes remain to be checked by the incident audit: production running an older commit before `09b18a8`/`59c6b7c`, misconfigured `APP_ENV=local` leaking password-reset codes, compromised credentials/default seeded admin, direct DB compromise, or an unrecorded custom route/deployment. The production audit procedure in section 5 is mandatory before declaring the incident closed.

### 1.3 Vulnerabilities confirmed and fixed

| ID | Severity | Vulnerability | Status |
|---|---|---|---|
| F1 | **High** | Privileged/status columns mass-assignable on `User`; legacy service/update paths unsafe | Fixed at model, controllers, services, seeders, factory |
| F2 | **High** | Disabled accounts could still log in and use existing tokens; reset could change disabled password | Fixed (`login` check, `EnsureUserIsActive`, middleware active checks, token revocation on deactivate/reset) |
| F3 | **Medium** | Browser tokens with wildcard `*` satisfied CAD plugin ability middleware | Fixed (`academy:web` scope + tests) |
| F4 | **Medium** | Course Admins could access legacy global CAD license endpoints | Fixed (`SupervisorMiddleware` + tests) |
| F5 | **Medium** | Supervisor summary/last-guard inferred from course assignments; role update used generic mass assignment | Fixed explicit flags, explicit role update path, last-active-supervisor guard includes removing `is_supervisor` |
| F6 | **Low-Medium** | SketchUp web auth trusted spoofable `Host: localhost` to bypass production TLS requirement | Fixed; production always requires HTTPS |
| F7 | **Low** | Certificate PDF regeneration skipped scope check when `course_id` was null | Fixed; supervisor or assigned course admin required |
| F8 | **Low** | Inactive password reset and Google callback account-linking edge cases | Fixed |
| F9 | **Medium** | Forged browser session cache could briefly render admin UI shell before server verification | Fixed in `auth-context.tsx`; backend was already denying APIs; Playwright delayed-auth test added |
| F10 | **Low** | Spatie/legacy role conflict and overly broad migration rollback | Fixed: legacy flags authoritative, Spatie Gate override disabled, rollback narrowed and verified |

---

## 2. Spatie / Legacy Role Compatibility

### Authoritative source

**Legacy boolean columns are authoritative:** `is_admin`, `is_supervisor`, `can_manage_tools`, `is_active`. All API policies, middleware, and business logic evaluate these flags. Spatie data is a synchronized mirror for role/permission reporting and future tooling and **must never independently grant Laravel Gate abilities**.

- `config/permission.php` has `register_permission_check_method => false`, so Spatie cannot override Gate decisions.
- `User::syncAuthorizationRoles()` derives roles strictly from trusted model state:
  - `is_admin = 0` → `student` (no permissions), regardless of stray orphan flags;
  - `is_admin = 1, is_supervisor = 1` → `supervisor` role with `manage_tools`, `manage_users`, `manage_licensing`, `manage_courses`;
  - `is_admin = 1, is_supervisor = 0` → `course_admin`, with direct `manage_tools` permission only if `can_manage_tools = 1`.
- `User::setPrivilegeFlags()` is explicit trusted server-side state mutation and normalizes `is_admin = false` to also clear `is_supervisor` and `can_manage_tools`.
- Saved event synchronizes roles when a user is created or role columns change; raw DB writes are outside the model lifecycle and are detected by the role-mismatch audit query.
- Registration/profile/admin user update cannot write roles/permissions or legacy privilege columns from untrusted input.
- `test_spatie_role_tampering_alone_cannot_grant_legacy_admin_authorization` proves assigning `supervisor` directly in Spatie without flags still produces `403` on `/api/v1/admin/users` and `can(User::PERMISSION_MANAGE_USERS) === false`.
- `test_role_mirror_mapping_stays_consistent_for_all_legacy_role_states` verifies all role/permission mappings, including legitimate Global Supervisor having all four permissions and tool manager scope.

### Legitimate Global Administrator verification

On the disposable migration copy, the legitimate global administrator retained:
- `is_admin=1`, `is_supervisor=1`, `can_manage_tools=1`, `is_active=1` (unchanged);
- Spatie role `supervisor` and all four management permissions;
- `isSupervisor() = 1`, `canManageTools() = 1`, `canManageLicensing() = 1`, and `canManageCourse(...) = 1` for every course.

---

## 3. Migration Safety Results

### Procedure

- Copied `academy_local_dev` (legitimate local data: 150 users, 1 privileged global admin, 149 students, 47 active, 103 inactive, 0 course-admin assignments) into a disposable MySQL database.
- Added four synthetic fixtures **only in the disposable copy** to exercise every role branch:
  - course admin (`1/0/0/1`)
  - tool manager (`1/0/1/1`)
  - inactive global supervisor (`1/1/1/0`)
  - orphan privilege flags (`0/1/1/1`)
- Snapshot of `users` id/email/flags/active before migration, 154 rows.
- Applied `2026_12_15_000002_create_permission_tables` and `2026_12_15_000003_seed_authorization_roles` only to the disposable copy.
- Compared user snapshot byte-for-byte, role counts, permissions, and per-account mappings.
- Tested rollback of `000003` and re-application.
- Dropped the disposable database after verification; local dev and production were untouched.

### Results

| Metric | Before | After migration | After rollback 000003 | After reapply |
|---|---:|---:|---:|---:|
| Users | 154 | 154 | 154 | 154 |
| Privileged/no-flag snapshot changes | — | **0** | **0** | **0** |
| Admins (`is_admin=1`) | 4 | 4 | 4 | 4 |
| Supervisors (`is_admin=1,is_supervisor=1`) | 2 | 2 | 2 | 2 |
| Non-supervisor admins (`is_admin=1,is_supervisor=0`) | 2 | 2 | 2 | 2 |
| Students (`is_admin=0`) | 150 | 150 | 150 | 150 |
| Active / Inactive | 50 / 104 | 50 / 104 | 50 / 104 | 50 / 104 |
| Roles | 0 tables | 3 roles | 0 (tables retained) | 3 roles |
| Permissions | 0 tables | 4 permissions | 0 | 4 permissions |
| `model_has_roles` | 0 | 154 | 0 | 154 |
| `model_has_permissions` | 0 | 1 (tool manager) | 0 | 1 |
| `role_has_permissions` | 0 | 4 (supervisor) | 0 | 4 |
| Role-mismatch audit query | n/a | **0 mismatches** | n/a | **0 mismatches** |

Role mappings after migration:

- Global admin → `supervisor` + 4 permissions.
- Synthetic course admin → `course_admin`, no extra permissions.
- Synthetic tool manager → `course_admin` + direct `manage_tools`.
- Synthetic inactive supervisor → `supervisor` mirror; activation still `0`; authorization blocked by active middleware.
- Synthetic orphan flags → `student`, no permission (matches effective legacy authorization because `is_admin=0`).

### Migration review

- `2026_12_15_000002_create_permission_tables.php`: standard additive Spatie tables; does not alter existing tables or rows.
- `2026_12_15_000003_seed_authorization_roles.php`: seeds 3 roles, 4 permissions, role permissions, and mirrors existing users using `insertOrIgnore` in 500-row chunks; never updates `users` or flags; MySQL 8/SQLite compatible `insertOrIgnore`.
- Updated backfill `down()` to delete only seeded roles/permissions; package FK cascades remove their pivots and preserve unrelated future role data.
- Local dev remained with roles tables absent and permission migrations pending (`roles_table=0`, migrations `0/0`); production was not touched.
- **Operational caveat:** application code with Spatie role sync expects `roles`/`permissions` tables to exist. Deploy migrations before/with the new code under maintenance mode, and do not issue `User` saves between deploying new code and running migrations.

---

## 4. Production Incident Assessment Status

**Status: UNVERIFIED — production database/logs were not accessed from this environment.** Local E2E and local dev audits do not establish production incident scope. A read-only audit by authorized production operators is required before closing the incident.

### Read-only audit procedure (authorized operators only)

> Use only approved read-only credentials, save outputs to a secure evidence location, redact PII before sharing, and do not run destructive SQL. Do not paste private user data into tickets/reports.

**Step 0 — Preserve evidence before changes**

1. Record production deployed commit (`git rev-parse HEAD` / release manifest) and environment flags (`APP_ENV`, `APP_DEBUG=false`, `APP_URL`, `SESSION_*`, `TRUSTED_PROXIES`, `SANCTUM_*`).
2. Copy relevant logs to secure evidence storage with checksums: Laravel `storage/logs/laravel-*.log`/`stack`, nginx/Next logs, queue worker logs, database backup/dump if permitted, `composer.lock`, `.env` variable names only (never copy secret values into reports).
3. Confirm `APP_ENV=production` (also check password-reset API returns no `reset_code` in production).
4. Record process/worker state and exact timestamps; do not delete logs.

**Step 1 — Privileged-account inventory (read-only SQL)**

```sql
SELECT id, uuid, email, is_admin, is_supervisor, can_manage_tools, is_active, created_at, updated_at
FROM users
WHERE is_admin = 1 OR is_supervisor = 1 OR can_manage_tools = 1
   OR (is_admin = 0 AND (is_supervisor = 1 OR can_manage_tools = 1))
ORDER BY id;
```

Review every row against known legitimate administrators; flag unexpected accounts, recent creations, or orphan flags.

**Step 2 — Privilege/flag change audit trail**

```sql
SELECT al.id, al.created_at, al.action, al.entity_type, al.entity_id,
       al.admin_id, al.old_values, al.new_values, al.ip_address, al.user_agent
FROM audit_logs al
WHERE al.action IN (
  'user_updated','user_status_toggled','course_admin_assigned','course_admin_removed',
  'user_course_assignments_updated','user_legacy_courses_updated',
  'official_english_name_corrected','tool_license_updated',
  'tool_license_reactivated','tool_license_deactivated'
)
OR (al.entity_type = 'User' AND (
  al.old_values LIKE '%is_admin%' OR al.new_values LIKE '%is_admin%'
  OR al.old_values LIKE '%is_supervisor%' OR al.new_values LIKE '%is_supervisor%'
  OR al.old_values LIKE '%can_manage_tools%' OR al.new_values LIKE '%can_manage_tools%'
))
ORDER BY al.created_at DESC;
```

Compare `old_values`/`new_values` for every role/status transition and verify `admin_id` was a legitimate active Global Supervisor at that time.

**Step 3 — New accounts with administrative actions**

```sql
SELECT u.id, u.email, u.created_at AS account_created_at,
       COUNT(al.id) AS admin_actions, MIN(al.created_at) AS first_admin_action,
       MAX(al.created_at) AS last_admin_action
FROM users u
LEFT JOIN audit_logs al ON al.admin_id = u.id
WHERE u.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
GROUP BY u.id, u.email, u.created_at
HAVING COUNT(al.id) > 0
ORDER BY u.created_at DESC;
```

Also list newly created privileged accounts in the last 90 days:

```sql
SELECT id, email, is_admin, is_supervisor, can_manage_tools, is_active, created_at
FROM users
WHERE is_admin = 1 AND created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
ORDER BY created_at DESC;
```

**Step 4 — Role/flag contradiction check (read-only)**

```sql
SELECT u.id, u.email, u.is_admin, u.is_supervisor, u.can_manage_tools,
       COALESCE(GROUP_CONCAT(r.name ORDER BY r.name), '') AS spatie_roles
FROM users u
LEFT JOIN model_has_roles mhr
  ON mhr.model_id = u.id AND mhr.model_type = 'App\\Models\\User'
LEFT JOIN roles r ON r.id = mhr.role_id
GROUP BY u.id, u.email, u.is_admin, u.is_supervisor, u.can_manage_tools
HAVING
  (u.is_admin = 0 AND COALESCE(GROUP_CONCAT(r.name ORDER BY r.name), '') NOT IN ('student',''))
  OR (u.is_admin = 1 AND u.is_supervisor = 1 AND COALESCE(GROUP_CONCAT(r.name ORDER BY r.name), '') <> 'supervisor')
  OR (u.is_admin = 1 AND u.is_supervisor = 0 AND COALESCE(GROUP_CONCAT(r.name ORDER BY r.name), '') <> 'course_admin');
```

Before the Spatie migration this query is expected to fail because `model_has_roles`/`roles` do not exist; run it after migration or skip until then.

**Step 5 — Tokens and sessions**

```sql
SELECT pat.id, pat.tokenable_id, u.email, pat.name, pat.abilities,
       pat.created_at, pat.last_used_at, pat.expires_at
FROM personal_access_tokens pat
JOIN users u ON u.id = pat.tokenable_id
WHERE pat.tokenable_type = 'App\\Models\\User'
ORDER BY pat.created_at DESC;
```

Review unexpected token names/abilities, tokens for inactive or unexpected privileged accounts, and recent tokens for newly created accounts. For Redis sessions, inspect only metadata/aggregates (do not dump encrypted payloads or secrets).

**Step 6 — Logs and requests**

- Search nginx/Next/Laravel logs for `POST /api/v1/auth/login` status `401/403/422/429`, `POST /api/v1/auth/register`, admin user endpoints, and traffic spikes around the incident window.
- Search Laravel logs for `SQLSTATE`, `User updated`, `user_updated`, `course_admin_assigned`, queue/SMTP failures, and 5xx.
- Check any host/Cloudflare/WAF audit logs and system login logs for unauthorized access around the incident window.
- Preserve copies before any containment action.

### If unauthorized privileged account is confirmed — containment for authorized operator execution

1. **Preserve evidence first** (database snapshot/backup + logs/checksums); do not delete the account or audit rows.
2. Disable the account (`is_active = 0`) and revoke its Sanctum tokens; force logout/invalidate its sessions if used.
3. Rotate affected credentials: admin passwords, any API/OAuth/SMTP/storage/DB credentials that may have been accessed; rotate `APP_KEY` only if session/cookie compromise is suspected (forces all sessions invalid).
4. Review and reverse any unauthorized role/flag/course-assignment changes from audited evidence; keep central legitimate Global Supervisor access intact.
5. Check for persistence: unexpected tokens, new admin accounts, modified queue/scheduler/cron, changed SMTP/OAuth/webhooks, extra database users, files/log tampering.
6. Notify owner and document timeline/actions; do not proceed to production release until containment is complete or release is being used as part of the approved containment window.

---

## 5. Regression Verification

All commands were run locally against the current working tree; production databases were not used.

| Check | Command / scope | Result |
|---|---|---:|
| Full PHPUnit | `php artisan test --colors=never` | **384 passed, 2151 assertions** |
| Dedicated security suite | `php artisan test --filter=SecurityHardeningPrivilegeTest` | **17 passed, 112 assertions** |
| Playwright security suite | `npx playwright test e2e/security --project=chromium-desktop` | **31 passed** (including privilege escalation, auth boundaries, session expiration, CAD device OAuth) |
| Playwright auth spec | `npx playwright test e2e/auth/auth.spec.ts --project=chromium-desktop` | **4 passed** |
| Playwright privilege spec | `npx playwright test e2e/security/privilege-escalation.spec.ts --project=chromium-desktop` | **5 passed** (registration/profile mass assignment, role tampering, plugin-token isolation, client cache spoofing) |
| Playwright course-admin access control | `e2e/course-admin/course-admin.spec.ts` + `course-admin-assignment.spec.ts` desktop | **5 + 5 passed** |
| Playwright supervisor / admin controls | `e2e/supervisor` desktop | **20 passed** (acceptance journey, operations, supervisor dashboard/courses/users/audit/queue) |
| Playwright student registration/profile & journey | `e2e/student/student.spec.ts` desktop and mobile | **6 + 6 passed** |
| Playwright connected student journey | `e2e/student/full-journey.spec.ts` desktop (with isolated queue worker running) | **6 passed** |
| Playwright certificate public/claim authorization | `e2e/public/certificates.spec.ts` desktop and mobile | **5 + 5 passed** |
| Playwright navigation access control | `e2e/public/navigation-access.spec.ts` desktop and mobile | **4 + 4 passed** |
| Playwright CAD activation providers | `e2e/tools/tools-activation-providers.spec.ts` desktop (AutoCAD/SketchUp/Maxtree) | **3 passed** |
| TypeScript E2E | `node templet/node_modules/typescript/bin/tsc --noEmit -p tsconfig.e2e.json` | **passed** |
| TypeScript frontend | `node templet/node_modules/typescript/bin/tsc --noEmit -p templet/tsconfig.json` | **passed** |
| Next.js production build | `npm run build` in `templet` | **passed** (50 routes/pages generated) |

### E2E fixture/UI drift resolved in isolated test harness

- Sign-in hydration race in `e2e/helpers/auth.ts`: waits for React props on sign-in form and post-login page hydration before interacting. Re-tested auth/security/student/admin flows green.
- Certificate verify hydration race in `e2e/public/certificates.spec.ts`: waits for hydrated verify form before filling/clicking.
- Certificate guest test updated to current intended UX: public verification remains visible; student-only claim entry is absent; claim page still redirects guests to sign-in.
- Missing unassigned-course fixture in E2E DB: `course-admin.spec.ts`, `authorization-boundaries.spec.ts`, and `security.spec.ts` now create a uniquely named synthetic unassigned course via supervisor API in the isolated E2E DB and clean it with `cleanupRun(RUN_ID)`. No business data database was contaminated.
- No full all-suite Playwright rerun after these fixes was performed; every listed affected suite was rerun and passed as recorded above.

---

## 6. Dependency Security — Laravel Pint Advisory

- Installed version: **`laravel/pint v1.30.3`** (dev dependency).
- Advisory: **PKSA-dsy9-9bhh-pkx6 / GHSA-x3fj-vxgr-g763**, “Arbitrary file write outside the project”, Medium, affected `>=1.31.0,<1.32.2 | <1.30.7`.
- **Applicability:** `v1.30.3` is in the affected `<1.30.7` branch, so the advisory applies to the local/dev toolchain.
- **Production exposure:** `laravel/pint` is in `require-dev` and is not installed by `composer install --no-dev`; no production runtime dependency advisory was reported.
- **Compatible remediation:** existing constraint `^1.27` permits a targeted update; dry-run `composer update laravel/pint --with-dependencies --dry-run` proposes only `laravel/pint v1.30.3 → v1.33.0` (0 other updates, 0 installs/removals). `v1.33.0` requires PHP `^8.3` (project is PHP 8.5) and is outside the affected range (`1.32.2+` / `1.30.7+` fixed lines).
- **Status:** **Not applied** — dependency upgrade approval was not granted; report separately as a dev-only unresolved risk. Recommended separate approved command: `composer update laravel/pint --with-dependencies` (single package update) then `composer audit`.

---

## 7. Remaining Security Issues / Residual Risks

1. **Production incident root cause is unverified** until the read-only production audit in section 4 is complete; if production is on an older commit or has a weak default admin credential/`APP_ENV` misconfiguration, that must be remediated separately.
2. **Pint dev advisory** remains unpatched pending dependency-change approval; not production runtime exposure.
3. **Password reset token entropy** is pre-existing 6 hex chars (24 bits), and production password-reset email delivery is not wired in this codebase; rate limited 5/min. Do not expose `reset_code` in production (`APP_ENV=production`); recommend longer token + real email flow as a follow-up auth task.
4. Existing browser tokens issued before the patch have wildcard `*` abilities until their normal expirations (`SESSION_LIFETIME=120` min); plugin tokens are already scoped. Operator may optionally force early logout/revoke with separate approval.
5. Legacy unused `UserService::createUser()` / `AdminUserController` methods remain in source (hardened and unrouted); consider removing in a separate cleanup.
6. Raw SQL changes to `users` bypass model-event Spatie synchronization; use the admin API/console paths and run the role-mismatch audit query after any emergency SQL. Legacy flags remain authoritative, so Spatie staleness cannot grant/deny application access.
7. Combined working tree still contains the prior uncommitted Phase 11 notification feature (`ToolSubscriptionNotificationService`, delivery job/table, email templates, SMTP placeholder changes) alongside security work; do not bundle unapproved features into the minimal security release without explicit owner decision.

---

## 8. Exact Files Changed / Added

### Phase 11B-specific changes (on top of Phase 11 working tree)

- Modified `config/permission.php` — disabled Spatie Gate permission override (`register_permission_check_method=false`), legacy flags authoritative.
- Modified `database/migrations/2026_12_15_000003_seed_authorization_roles.php` — safer narrow rollback.
- Modified `templet/src/lib/auth-context.tsx` — do not trust cached profile to end loading/auth gating before `/api/auth/me`.
- Modified `tests/Feature/SecurityHardeningPrivilegeTest.php` — added 4 dedicated tests (17 total): direct model create/update, legacy vulnerable surface reproduction vs patched block, Spatie-only tampering denial, all-role mirror mapping.
- Modified `e2e/helpers/auth.ts` — wait for sign-in form hydration and post-login page hydration.
- Modified `e2e/public/certificates.spec.ts` — hydration wait and current public-verification/nav expectation.
- Modified `e2e/security/authorization-boundaries.spec.ts`, `e2e/security/security.spec.ts`, `e2e/course-admin/course-admin.spec.ts` — self-contained synthetic unassigned-course fixtures with cleanup.
- Modified `e2e/security/privilege-escalation.spec.ts` — prove forged cache cannot render admin shell while `/api/auth/me` is pending.
- Added `SECURITY_HARDENING_AUTH_PHASE11B_FINAL.md` (this report).

### Security release files in the combined working tree (Phase 11 + 11B)

- Added: `app/Http/Middleware/EnsureUserIsActive.php`, `app/Http/Middleware/SupervisorMiddleware.php`, `config/permission.php`, `database/migrations/2026_12_15_000002_create_permission_tables.php`, `database/migrations/2026_12_15_000003_seed_authorization_roles.php`, `tests/Feature/SecurityHardeningPrivilegeTest.php`, `e2e/security/privilege-escalation.spec.ts`, `SECURITY_HARDENING_AUTH_PHASE11.md`, `SECURITY_HARDENING_AUTH_PHASE11B_FINAL.md`.
- Modified security code: `app/Models/User.php`, `app/Http/Middleware/AdminMiddleware.php`, `app/Http/Controllers/Api/V1/AcademyApiController.php`, `app/Http/Controllers/Api/V1/Admin/UserManagementController.php`, `app/Http/Controllers/Api/V1/Admin/QueueManagementController.php`, `app/Http/Controllers/Api/V1/Admin/CertificateManagementController.php`, `app/Http/Controllers/Admin/AdminUserController.php`, `app/Http/Controllers/Admin/AdminAutocadLicenseController.php`, `app/Http/Controllers/Admin/AdminSketchupLicenseController.php`, `app/Http/Controllers/Api/V1/Admin/ToolActivationController.php`, `app/Http/Controllers/SketchupAuthorizationController.php`, `app/Http/Requests/UserRequests/UpdateUserDetailRequest.php`, `app/Http/Requests/UserRequests/UserRequest.php`, `app/Services/RoundService.php`, `app/Services/UserServices/AuthService.php`, `app/Services/UserServices/UserService.php`, `routes/api.php`, `routes/web.php`, `database/factories/UserFactory.php`, `database/seeders/AdminUserSeeder.php`, `database/seeders/DatabaseSeeder.php`, `database/seeders/E2eTestUsersSeeder.php`, `database/seeders/Phase02C1DemoSeeder.php`, `templet/src/lib/auth-context.tsx`.
- Modified test fixtures: `tests/Feature/AdminAutocadLicenseTest.php`, `AdminSketchupLicenseTest.php`, `AdminMaxtreeLicenseTest.php`, `Batch3StudentAndOperationalBatchTest.php`, `Phase04BUserManagementTest.php`, `SketchupAuthTest.php`, `V1DatabaseFoundationTest.php`, `e2e/helpers/auth.ts`, `e2e/public/certificates.spec.ts`, `e2e/security/authorization-boundaries.spec.ts`, `e2e/security/security.spec.ts`, `e2e/course-admin/course-admin.spec.ts`, `e2e/security/privilege-escalation.spec.ts`.
- Dependency/config: `composer.json`, `composer.lock`, `bootstrap/cache/packages.php`, `bootstrap/cache/services.php` — Spatie 8.6.3 integration only (0 dependency upgrades).
- Preserved prior Phase 11 notification files (not part of minimal security fix): `.env.example`, `config/mail.php`, `deploy/production/env.laravel.production.example`, `routes/console.php`, prior modified controller hooks, untracked `app/Console/Commands/SendToolSubscriptionNotificationsCommand.php`, `app/Jobs/SendToolSubscriptionNotificationJob.php`, `app/Mail/`, `app/Models/ToolSubscriptionNotificationDelivery.php`, `app/Notifications/ToolSubscriptionAdminNotification.php`, `app/Services/Tools/ToolSubscriptionNotificationService.php`, `database/migrations/2026_12_15_000001_create_tool_subscription_notification_deliveries_table.php`, `resources/views/emails/tool-subscription/`, `tests/Feature/ToolSubscriptionNotificationsTest.php`, `e2e/tools/tool-subscription-notifications.spec.ts`, `TOOL_SUBSCRIPTION_NOTIFICATIONS_PHASE11.md`.
- No production files/databases were modified; no commit/push/deploy.

---

## 9. Production Deployment Plan (Controlled Manual Rollout)

> **Owner authorization required.** Do not auto-deploy while pending migrations exist. Because Phase 11 notification feature is also uncommitted in the same tree, the release manager must explicitly select either:
> - **Minimal security release:** security files + migrations `2026_12_15_000002` and `000003` + frontend auth-context fix (recommended), excluding unrelated notification feature changes; or
> - **Combined approved release:** include `2026_12_07_000002` (if not yet applied), `2026_12_15_000001`, `000002`, `000003` and verify Zoho mail configuration.
>
> The steps below assume a planned maintenance window. No step has been executed on production.

### 9.1 Pre-deployment gates

1. Complete read-only production audit (section 4); preserve evidence and contain any confirmed unauthorized privileged account first.
2. Confirm release candidate commit/artifact (not currently committed locally; requires approved commit/push by owner) and `composer.lock` includes `spatie/laravel-permission 8.6.3`.
3. Verify no unexpected local modifications / test data; never deploy `tests/`, `e2e/`, reports, or local storage backups.
4. **Verified backup:**
   - `mysqldump --single-transaction --quick --routines --triggers ... academy_production | gzip > /secure-backups/academy_production_$(date +%Y%m%d_%H%M%S).sql.gz`
   - Store/check `sha256sum`; verify restore into a disposable database and compare table/row counts (`users`, `roles` absent/present, `certificates`, `courses`); never restore into production during dry run.
   - Back up `storage/app/private`, `storage/app/public`/symlink, deployed `.env` via secret manager (not into repo/report), `composer.lock`, release manifest.
5. Record pre-deploy baseline counts (total users, active/inactive, privileged rows, courses, certificates) and `php artisan migrate:status` output.
6. Confirm production `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`/frontend URLs HTTPS, `TRUSTED_PROXIES` exact, `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax`, DB/Redis reachable, disk space sufficient.

### 9.2 Safe release sequence

```bash
# 1) Put app in maintenance mode and stop write workers first
php artisan down --retry=60
sudo supervisorctl stop academy-worker:*    # adjust to real worker program
# leave nginx/php-fpm serving maintenance response

# 2) Install approved release artifact/dependencies
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction

# 3) Build and publish Next.js
cd templet && npm ci && npm run build && cd ..

# 4) Run additive migrations in exact order (minimal security release: 000002, 000003)
php artisan migrate --force
php artisan permission:cache-reset
php artisan config:clear
php artisan cache:clear

# 5) Rebuild caches
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# 6) Restart services/workers so all load the new code
sudo systemctl restart php8.5-fpm
sudo systemctl restart academy-next
sudo supervisorctl start academy-worker:*
php artisan queue:restart

# 7) Smoke checks (step 9.3) then leave maintenance
php artisan up
```

- Migrations order if combined approved release and earlier migrations pending: `2026_12_07_000002_add_is_featured_to_courses_table` → `2026_12_15_000001_create_tool_subscription_notification_deliveries_table` → `000002_create_permission_tables` → `000003_seed_authorization_roles`.
- Do not run seeders, `migrate:fresh`, or `db:wipe` on production.
- Deploy code only after DB backup; `000002` creates tables and `000003` only inserts role/permission/pivot rows; no existing user rows/flags are updated.
- If production has a Redis cache containing old permission cache: `permission:cache-reset` + cache clear as above.

### 9.3 Deployment-time verification and authorization smoke tests

- `php artisan migrate:status` — all expected migrations `Ran`; no unexpected pending migrations.
- `php artisan about` / env check — `APP_ENV=production`, `APP_DEBUG=false`; verify forgot-password response has `reset_code: null` without creating a user.
- Run role-mismatch SQL from section 4 on production after migration → expect `0` mismatches; record privileged account count matches pre-deploy baseline (plus approved changes if any).
- Health: `GET /up` 200; public catalog/tools; Next routes/assets; certificate public verification; student dashboard/login; queue worker `failed_jobs` 0.
- Authorization smoke tests using existing approved accounts (do not create elevated production accounts):
  - Global Supervisor: `/api/auth/me` shows supervisor, `/api/v1/admin/users` 200, `/api/v1/admin/academy/overview` 200, `/api/v1/admin/tools` 200; `/api/v1/admin/certificates` 200.
  - Student: `/api/auth/me` is_admin false; `/api/v1/admin/users` 403; `/api/v1/admin/courses` 403; browser token cannot satisfy `/api/v1/autocad/license/status` plugin ability (403).
  - Course Admin (if present): assigned course 200; unassigned/global user directory 403; legacy `/admin/users/<id>/*-license` 403.
  - Disabled user (if testable with an approved inactive synthetic/test account or staging): login 403; existing token `/api/auth/me` 403.
  - If a synthetic registration probe is approved, include `is_admin=true` in payload, confirm stored flags remain false/student role, then delete the exact synthetic probe account/tokens with owner approval.
- Check Next UI role banners/403 states, cookie flags `Secure; HttpOnly; SameSite=Lax`, no 5xx in logs for 10 minutes.

### 9.4 Rollback strategy

1. If smoke test fails: put maintenance mode, restore previous application artifact and `composer.lock` (`composer install --no-dev`), rebuild/restart Next/php-fpm/workers, restore caches; old code does not depend on Spatie tables, so additive tables can remain safely.
2. If only role backfill needs reversal: `php artisan migrate:rollback --step=1 --force` rolls back only `000003` (removes seeded roles/permissions and their pivot rows; does not change `users`). Keep `000002` tables unless a full rollback is explicitly approved; dropping `000002` is additive-table only.
3. Restore database from pre-deploy backup **only** if unexpected data corruption is detected and rollback cannot otherwise be resolved; verify restore separately first.
4. Restart services and rerun health/authorization smoke checks; do not roll back unrelated prior migrations.

### 9.5 Queue, session, and token implications

- Stop queue workers during migration and restart after deploy (`queue:restart`) so workers load new code and do not write against missing Spatie tables.
- Existing Laravel sessions remain compatible; if session/cookie compromise suspected, rotating `APP_KEY` forces global re-login; otherwise no forced logout.
- Existing browser Sanctum tokens issued before deploy remain valid until their short expiry (config `SESSION_LIFETIME=120` minutes) and carry wildcard abilities until then; new tokens use `academy:web`. Optional early revocation/forced logout requires separate operator approval; plugin tokens are already scoped.
- New migrations add tables/role rows only; no existing session/token rows are deleted by deployment. Password reset/deactivation now revoke tokens for future events only.
- Existing queued jobs for certificates/notifications are compatible with old/new schema; check failed jobs after restart. If notification feature excluded, ensure its code/migration are not deployed together.

### 9.6 Monitoring after release

- Alert/log review for 24 hours (and periodic afterwards):
  - failed login spikes (`POST /api/v1/auth/login` 401/403/422/429) and registration spikes;
  - any `users` row where privilege flags changed; compare privileged account inventory daily against baseline;
  - audit logs actions `user_updated`, `user_status_toggled`, `course_admin_assigned`, `course_admin_removed`, `tool_license_updated`, and admin actions by newly created accounts;
  - unexpected `/api/v1/admin/*` 403/200 patterns and plugin-token ability failures;
  - `failed_jobs` count/queue worker health, 5xx, SMTP/queue failures;
  - role-mismatch query result 0; tokens with `*` abilities decreasing to zero as sessions expire.
- Escalate any new privileged account, role mismatch, or admin action by an unrecognized account immediately to the incident containment procedure in section 4.

---

## 10. GO / NO-GO Verdict

**Verdict: CONDITIONAL GO for a controlled, manual production security rollout — NO-GO for automatic deployment or unattended release.**

- **Local security readiness: GO.** The privilege-escalation weakness class is blocked and covered by dedicated PHPUnit + Playwright tests; full PHPUnit (384 passed), targeted Playwright security/auth/authorization/student/admin/CAD/certificate suites, both TypeScript checks, and Next.js production build passed. Migrations are additive and were validated on a disposable representative copy with zero user-row changes and safe rollback/reapply.
- **Mandatory conditions before production execution:**
  1. Owner authorization and approved commit/push/release artifact (no commit/push/deploy done here).
  2. Complete read-only production incident audit and preserve evidence; contain any confirmed unauthorized privileged account first.
  3. Verified production database backup with restore proof.
  4. Apply migrations in the documented order under maintenance mode before/with new code; select minimal security release and do not bundle unapproved Phase11 notification feature unless explicitly approved.
  5. Run deployment-time authorization smoke tests and post-release monitoring.
- **No-go triggers:** uncontained unauthorized production admin account, production DB backup not verified, pending migration mismatch, or attempted automatic deploy.
- Residual issue: dev-only `laravel/pint v1.30.3` advisory remains unpatched pending approval; no production runtime advisory reported.
