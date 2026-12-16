# Security Hardening Audit — Authentication, Authorization, Validation & Privilege Escalation

**Date:** 2026-12-15  
**Scope:** Laravel 13 / PHP 8.5 Academy API + Next.js BFF/backend authorization, user management, role assignment, mass assignment, and admin route boundaries.  
**Mode:** Read-only audit first, then local fixes and isolated-database verification. No production database access, no production migrations, no deploy, commit, or push.

---

## 1. Executive Summary

The audit found and fixed five privilege-boundary issues plus three defence-in-depth gaps:

| ID | Severity | Issue | Root cause | Status |
|---|---|---|---|---|---|
| F1 | **High** | Privilege/status columns were mass-assignable on the `User` model | `is_admin`, `is_supervisor`, `can_manage_tools`, `is_active` and English-name lock fields were in `#[Fillable]`; legacy helpers passed arrays directly to `User::create()` | **Fixed** |
| F2 | **High** | Deactivated accounts could log in and keep using existing browser tokens | Login had no `is_active` check; no active-account middleware on protected browser routes; `AdminMiddleware` checked only `is_admin` | **Fixed** |
| F3 | **Medium** | Browser Sanctum tokens could satisfy CAD plugin ability checks | Browser login issued `['*']` abilities; Sanctum treats `*` as matching every ability including `autocad:access`, `sketchup:access`, `maxtree:access` | **Fixed** |
| F4 | **Medium** | Course Admins could read/update legacy global CAD license endpoints | Legacy `/admin/users/{user}/*-license` routes used only `AdminMiddleware` (any admin), not Global Supervisor scope | **Fixed** |
| F5 | **Medium** | Role summary and last-supervisor protection were inconsistent with real authority columns | Supervisor display/last-guard inferred from missing course assignments instead of `is_supervisor`; role updates still went through generic `$user->update($validated)` | **Fixed** |
| F6 | **Low-Medium** | SketchUp web authorization trusted a client-supplied `Host: localhost` header in production | Legacy local-host bypass remained in `SketchupAuthorizationController::code()` | **Fixed** |
| F7 | **Low** | Certificate PDF regeneration lacked an explicit supervisor/scope check for certificates with no `course_id` | Controller checked only `if ($certificate->course_id && !canManageCourse(...))` | **Fixed** |
| F8 | **Low** | Disabled-account password reset and Google callback hardening gaps | Reset could still change a disabled account password; Google callback did not reject disabled accounts or protect an existing linked `google_id` | **Fixed** |

Public registration and profile update already used explicit field whitelists before this task, but the underlying model allowed untrusted privilege fields to be written if any present or legacy/future code path passed request data into `User::create()` / `update()`. That model-level mass-assignment exposure was the root cause enabling ordinary-user-to-admin escalation, and it is now removed at the model, controller, service, factory, and seeder layers.

---

## 2. Dependency Verification — `spatie/laravel-permission`

Before this task:

- `spatie/laravel-permission` was **not** present in `composer.json` / `composer.lock`.
- Verified latest compatible release from Packagist: **8.6.3**, requiring `php: ^8.3` (compatible with PHP 8.5) and `illuminate/*: ^12.0|^13.0` (compatible with Laravel 13.40).
- Installed with Composer: only two new packages (`spatie/laravel-permission 8.6.3`, `spatie/laravel-package-tools 1.93.3`), **0 dependency upgrades/removals**.
- Published `config/permission.php`.
- Added additive migration `2026_12_15_000002_create_permission_tables.php` and mirror/backfill migration `2026_12_15_000003_seed_authorization_roles.php`.
- Existing boolean columns remain the authoritative runtime flags for backward compatibility; Spatie roles/permissions are kept synchronized from trusted server-side saves:
  - `student` role for ordinary users;
  - `course_admin` for admin accounts without global supervisor;
  - `supervisor` for global supervisors, with all management permissions;
  - explicit `manage_tools` permission for tool managers.
- Installing Spatie is only one layer; the actual privilege-escalation fixes are below.

**Residual dependency note:** `composer audit` reports one pre-existing dev-only advisory in `laravel/pint` (`GHSA-x3fj-vxgr-g763`, arbitrary file write outside project, affected `>=1.31.0,<1.32.2|<1.30.7`). It was not upgraded automatically because dependency upgrades require explicit approval; recommend updating Pint in a separate approved change. No production dependency advisory was reported.

---

## 3. Detailed Findings & Fixes

### F1 — High: User model mass assignment of privileged columns

**Evidence before fix**

`app/Models/User.php` declared:

```php
#[Fillable([
    'uuid', 'name', 'email', 'password',
    'is_admin', 'is_supervisor', 'can_manage_tools', 'is_active',
    'google_id', 'official_english_name',
    'is_english_name_locked', 'english_name_locked_at', 'english_name_locked_by_admin_id',
])]
```

Unsafe/untrusted-array write paths also existed in legacy/dead code such as `UserService::createUser(array $data)` using `User::create($data)`, and `UserManagementController` updated roles via generic `$user->update($validated)`.

**Fix**

- Removed all privilege/status/lock columns from `User::$fillable`; only identity/profile fields remain fillable (`uuid`, `name`, `email`, `password`, `google_id`, `official_english_name`).
- Added explicit server-side method `User::setPrivilegeFlags(bool $isAdmin, bool $isSupervisor, bool $canManageTools, bool $isActive)` using `forceFill()` only from authorized code. It enforces `is_admin = false => is_supervisor = false, can_manage_tools = false`.
- `UserManagementController::update()` now uses `Arr::only` for profile fields and calls `setPrivilegeFlags()` explicitly; it never passes request data containing role flags to mass assignment.
- Registration uses `User::forceCreate()` with explicit non-privileged defaults; profile update assigns only whitelisted fields.
- Hardened `UserService::createUser()` and `AuthService::handleGoogleCallback()` to explicit field allowlists / safe defaults.
- Updated seeders to use trusted `forceFill()`/`setPrivilegeFlags()`; removed role/status writes from mass-assignable helper calls.
- `UserFactory` now defaults to `is_active = true`, `is_admin = false`, `is_supervisor = false`, `can_manage_tools = false` for test fixtures.
- `User::lockOfficialEnglishName()` and `updateOfficialEnglishNameBySupervisor()` now use `forceFill()->save()`.

**Root cause:** privilege state lived in the same mass-assignable model surface as public profile fields, with no central privileged-field guard.

---

### F2 — High: Inactive accounts retained login and token access

**Evidence before fix**

- `AcademyApiController::login()` checked only password hash; no `is_active` check.
- `AdminMiddleware` checked only `is_admin`; no `is_active` check.
- Protected browser API groups had no active-account middleware, so a deactivated account with an existing Sanctum token kept student/admin access.
- `resetPassword()` allowed changing a disabled account password and did not revoke existing tokens.

**Fix**

- Login now rejects inactive users (`403`, Arabic disabled-account message).
- Added `app/Http/Middleware/EnsureUserIsActive.php` and applied it to protected browser API groups (invitations enroll, student v1 routes, `/auth/me`, profile, dashboard, device approval) and browser CAD device authorization routes; logout remains reachable so an inactive account can clear its session.
- `AdminMiddleware` now requires active + admin; `SupervisorMiddleware` requires active + admin + global supervisor; `UserManagementController` / `QueueManagementController` supervisor checks include active state.
- Deactivation (`toggleStatus` / `update` / legacy admin toggle) revokes the target user's Sanctum tokens.
- Password reset rejects inactive accounts, and successful reset revokes existing tokens.

---

### F3 — Medium: Browser token wildcard abilities satisfied CAD plugin abilities

**Evidence before fix**

`AcademyApiController::createBrowserToken()` issued `$user->createToken('academy-nextjs', ['*'], ...)`. Sanctum's `PersonalAccessToken::can()` returns `true` for any ability when `'*'` is present, so a normal browser token passed `EnsureAutocadTokenAbility` / `EnsureSketchupTokenAbility` / `EnsureMaxtreeTokenAbility` checks (`can('autocad:access')`, etc.).

**Fix**

- Browser tokens are now scoped to `['academy:web']`.
- Plugin tokens remain separately scoped to `autocad:access`, `sketchup:access`, `maxtree:access`.
- Added PHPUnit and Playwright tests proving a browser session cannot access `/api/v1/autocad/license/status` as a plugin client.

---

### F4 — Medium: Legacy CAD license endpoints allowed any admin

**Evidence before fix**

`routes/web.php` protected legacy `/admin/users/{user}/*-license` JSON endpoints with `auth` + `AdminMiddleware` only. A Course Admin (`is_admin = true`, `is_supervisor = false`) could read/update CAD licenses through them, while the newer API user-management endpoints correctly require Global Supervisor.

**Fix**

- Added `SupervisorMiddleware` and wrapped all six legacy license GET/PUT endpoints with it.
- Updated legacy license controller tests to use explicit Global Supervisor fixtures and added test coverage proving Course Admin receives `403` and no license row is created.

---

### F5 — Medium: Role summary / last-supervisor guard inconsistency

**Evidence before fix**

- `UserManagementController::formatUserSummary()` computed `is_supervisor = is_admin && assignedCourses empty`, instead of the actual authorization column.
- Last-active-supervisor protection counted admins with no course assignments, and did not block removing `is_supervisor` from the last active supervisor.
- Role changes went through generic `$user->update($validated)`.

**Fix**

- Summary uses `$u->isSupervisor()`.
- Role filters/stats use explicit `is_supervisor` flag.
- Last-supervisor guard triggers when a currently active supervisor would lose admin, supervisor flag, or active status, and counts other active `is_admin && is_supervisor` accounts.
- Role changes use explicit `setPrivilegeFlags()`, audit logs remain recorded, and Spatie roles synchronize on trusted saves.
- Course assignment revoke path in `RoundService` no longer calls mass-assignable `update(['is_supervisor' => false])`; it uses `setPrivilegeFlags()`.

---

### F6 — Low-Medium: SketchUp production Host-header TLS bypass

`SketchupAuthorizationController::code()` treated any request with a client-controlled `Host` of `localhost`, `127.0.0.1`, `::1`, or `10.0.2.2` as local even in production, allowing plain HTTP device authorization if Host header could be spoofed. Fixed to match AutoCAD behavior: plain HTTP is allowed only outside production; production always requires TLS.

### F7 — Low: Certificate PDF regeneration scope

`CertificateManagementController::regeneratePdf()` skipped authorization when `course_id` was null, allowing any admin (including Course Admin) to regenerate unscoped certificates. Fixed: Global Supervisor is always allowed; other admins require an assigned non-null course.

### F8 — Low: Password reset and Google callback hardening

- Password reset for inactive accounts is rejected and existing tokens are revoked on password reset.
- Google callback rejects inactive accounts, preserves an existing linked `google_id`, rejects mismatched links, and creates new accounts with explicit non-privileged defaults.
- Legacy admin user controller dead methods (`toggleStatus`, `destroy`) now require active Global Supervisor and deactivation revokes tokens.

---

## 4. Route, Middleware, Policy & Gate Audit

Verified route boundaries from `php artisan route:list` and source:

- **Public registration/login/profile:** registration/profile do not accept role/status fields; Spatie sync assigns only student role; browser token scoped to `academy:web`.
- **Admin API group** (`/api/v1/admin/*`): `auth:sanctum,web` + `AdminMiddleware` (active + `is_admin`) + controller policies/scopes.
- **User management API** (`/api/v1/admin/users/*`): `authorizeSupervisor` requires active Global Supervisor; role/status/assignment/license mutations explicit and audited. Course Admin and Student tests receive `403`.
- **Legacy admin web redirects** (`/admin/*`): auth + `AdminMiddleware` (active admin).
- **Legacy CAD license endpoints** (`/admin/users/{user}/*-license`): auth + `AdminMiddleware` + `SupervisorMiddleware`.
- **Queue management** (`/api/v1/admin/queue/*`): active Global Supervisor only.
- **Tools CMS / activation**: `ToolPolicy` / `canManageTools()`; sensitive activation listing and license-changing operations restricted to supervisor/tool-manager scope as designed; Course Admin without tool permission forbidden.
- **Course/round/enrollment/project/certificate/questionnaire admin endpoints:** existing `CoursePolicy`, `RoundPolicy`, `RoundEnrollmentPolicy`, `RoundInvitationLinkPolicy`, `StudentProjectSubmissionPolicy`, `CertificatePolicy` scope checks confirmed; questionnaire/certificate services reject unassigned course operations.
- **Student endpoints:** ownership/scoping policies and active-account middleware verified (notifications, certificates, projects, invitations, device approval).
- **Public certificate verification/download:** remains public by design with active/inactive handling.
- **CAD plugin routes:** scoped abilities enforced separately; active checks remain in controllers; browser tokens no longer satisfy plugin abilities.

---

## 5. Existing User Privilege Audit (Read-Only)

No accounts were automatically modified, demoted, deleted, or role-changed. Production database was **not** accessed.

### Local development DB (`academy_local_dev`, read-only queries)

- Total users: `150`
- Users with `is_admin = 1`: `1` — `admin@academy.com` (`admin=1`, `supervisor=1`, `can_manage_tools=1`, `active=1`)
- Users with orphan privilege flags (`is_admin = 0` but `is_supervisor = 1` or `can_manage_tools = 1`): `0`
- No unauthorized elevated accounts found in local development data.

### Isolated E2E DB (`academy_e2e_test`, read-only before test migration)

- Elevated rows:
  - `admin@academy.com` — demo seed, `admin=1`, `supervisor=1`, `tools=0`, `active=0`
  - `test-admin@academy.test` — synthetic supervisor fixture, active
  - `test-course-admin@academy.test` — synthetic course admin fixture, active
  - `phase01.supervisor@academy.test` — synthetic phase-01 supervisor fixture, active
- All other accounts had no privilege flags.
- These accounts were left untouched (flags unchanged); only additive Spatie role tables were migrated in the isolated test DB.

**Recommendation for production:** Run the equivalent read-only query against production during an approved maintenance window before migration:

```sql
SELECT id, email, is_admin, is_supervisor, can_manage_tools, is_active, created_at
FROM users
WHERE is_admin = 1 OR is_supervisor = 1 OR can_manage_tools = 1
   OR (is_admin = 0 AND (is_supervisor = 1 OR can_manage_tools = 1))
ORDER BY id;
```

Do not change production accounts until the owner reviews the result.

---

## 6. Files Changed / Added

**Added**
- `app/Http/Middleware/EnsureUserIsActive.php`
- `app/Http/Middleware/SupervisorMiddleware.php`
- `config/permission.php`
- `database/migrations/2026_12_15_000002_create_permission_tables.php`
- `database/migrations/2026_12_15_000003_seed_authorization_roles.php`
- `tests/Feature/SecurityHardeningPrivilegeTest.php`
- `e2e/security/privilege-escalation.spec.ts`
- `SECURITY_HARDENING_AUTH_PHASE11.md` (this report)

**Modified (security task)**
- `app/Models/User.php`
- `app/Http/Controllers/Api/V1/AcademyApiController.php`
- `app/Http/Controllers/Api/V1/Admin/UserManagementController.php`
- `app/Http/Controllers/Api/V1/Admin/QueueManagementController.php`
- `app/Http/Controllers/Api/V1/Admin/CertificateManagementController.php`
- `app/Http/Controllers/Admin/AdminUserController.php`
- `app/Http/Controllers/SketchupAuthorizationController.php`
- `app/Http/Middleware/AdminMiddleware.php`
- `app/Http/Requests/UserRequests/UpdateUserDetailRequest.php`
- `app/Http/Requests/UserRequests/UserRequest.php`
- `app/Services/RoundService.php`
- `app/Services/UserServices/AuthService.php`
- `app/Services/UserServices/UserService.php`
- `routes/api.php`, `routes/web.php`
- `e2e/helpers/auth.ts` (wait for sign-in React hydration before clicking)
- `database/factories/UserFactory.php`
- `database/seeders/AdminUserSeeder.php`, `DatabaseSeeder.php`, `E2eTestUsersSeeder.php`, `Phase02C1DemoSeeder.php`
- Existing PHPUnit fixtures updated for explicit supervisor/active semantics: `AdminAutocadLicenseTest.php`, `AdminSketchupLicenseTest.php`, `AdminMaxtreeLicenseTest.php`, `Batch3StudentAndOperationalBatchTest.php`, `Phase04BUserManagementTest.php`, `SketchupAuthTest.php`, `V1DatabaseFoundationTest.php`
- `composer.json`, `composer.lock`, `bootstrap/cache/packages.php`, `bootstrap/cache/services.php` (Spatie install/discovery only; no dependency upgrades)

Prior uncommitted Phase 11 subscription notification changes remain preserved.

---

## 7. Test Evidence

### PHPUnit

- Targeted new security suite: `php artisan test --filter=SecurityHardeningPrivilegeTest` — **13 passed, 79 assertions**.
- Full suite: `php artisan test --colors=never` — **380 passed, 2118 assertions**.

### Playwright

- New privilege escalation suite: `npx playwright test e2e/security/privilege-escalation.spec.ts --project=chromium-desktop` — **5 passed** (registration mass assignment, student profile/API role tampering, browser token vs CAD plugin ability, Course Admin global users/license denial, forged sessionStorage cache admin UI denial).
- After fixing the pre-existing login-ui hydration race in `e2e/helpers/auth.ts` (wait for React props on the sign-in form before clicking):
  - `e2e/auth/auth.spec.ts --project=chromium-desktop` — **4 passed**.
  - `e2e/security --project=chromium-desktop` — **23 passed**; 2 pre-existing failures in `authorization-boundaries.spec.ts` / `security.spec.ts` because the current isolated E2E DB contains only one course (`courses=1`), so the “unassigned second course” fixture is missing (`404`/missing UUID). These failures are fixture-data drift, not authorization regressions; all privilege-escalation assertions pass.
- Full Playwright run (before the login helper hydration wait): 63 passed / 55 failed / 45 did not run; failures were dominated by the same sign-in hydration race plus pre-existing certificate/header and single-course fixture drift unrelated to the security changes. No production code was changed to mask those fixture issues.

### TypeScript / build

- `node templet/node_modules/typescript/bin/tsc --noEmit -p tsconfig.e2e.json` — **passed**.
- `node templet/node_modules/typescript/bin/tsc --noEmit -p templet/tsconfig.json` — **passed**.
- Next.js production build (`npm run build` in `templet`) — **passed** (50 pages/routes generated).

### Database migration safety

- Isolated E2E DB (`academy_e2e_test`) only was migrated with additive migrations:
  - `2026_12_07_000002_add_is_featured_to_courses_table`
  - `2026_12_15_000001_create_tool_subscription_notification_deliveries_table`
  - `2026_12_15_000002_create_permission_tables`
  - `2026_12_15_000003_seed_authorization_roles`
- Local development DB (`academy_local_dev`) was intentionally **not migrated or modified** during this read-only audit; new migrations remain pending there and in production.
- No `migrate:fresh`, `db:wipe`, user deletion, role change, or production database access occurred.

---

## 8. Deployment / Migration Notes

- New migrations are additive but required before deploying this code to any environment where `User` saves occur (Spatie role sync touches role/permission tables).
- Auto-deploy refuses pending migrations; release must be manual/approved with backup, migration, cache clear, and verification.
- No production deployment, commit, push, or production secrets changes were made.
- Phase 11 Zoho SMTP App Password and production notification migration remain pending from the prior task and are unchanged.

---

## 9. Residual Risks / Open Items

1. `laravel/pint` dev advisory (`GHSA-x3fj-vxgr-g763`) remains unpatched pending dependency upgrade approval.
2. Password reset token entropy is pre-existing 6 hex characters (24 bits) and production email delivery is not wired; rate limiting is 5/min. Recommend moving to a longer high-entropy token + email delivery in a dedicated auth task (would require updating the forgot-password UI label).
3. Production user table could not be inspected from this environment; owner should run the read-only audit query in section 5 before migration.
4. Legacy unused `UserService::createUser()` / `AdminUserController` methods remain in source but are hardened and not routed; consider removing dead legacy code in a cleanup task.
5. Phase 11 notification deployment items from `TOOL_SUBSCRIPTION_NOTIFICATIONS_PHASE11.md` remain unchanged.
