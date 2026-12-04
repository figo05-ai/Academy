# 2026-11-27 — Academy Remaining E2E Acceptance

## Executive Summary

Implemented and executed the four remaining acceptance areas: graduation project lifecycle, course-admin assignment lifecycle, CAD device-code OAuth, and session expiration. Final full Playwright run: **119/119 PASS** (desktop + mobile). Laravel PHPUnit: **301/301 PASS**. TypeScript and Next.js production build: **PASS**. One live integration remains explicitly **BLOCKED**: SketchUp HTTPS device-code exchange.

## Scope

- Real Chromium browser tests through Next.js UI → BFF → Laravel API → isolated MySQL.
- No production database writes.
- No S3/Contabo configuration or testing.
- No commit, push, deployment, or destructive Git operations.
- Existing uncommitted work preserved.

## Implementation Details

### New test suites

- `e2e/student/graduation-project-lifecycle.spec.ts`
- `e2e/course-admin/course-admin-assignment.spec.ts`
- `e2e/security/cad-device-oauth.spec.ts`
- `e2e/security/session-expiration.spec.ts`

### Application fixes

- Explicit `users.is_supervisor` role to prevent a revoked Course Admin from becoming a global supervisor.
- Finite browser-token lifetime and matching cookie lifetime for real session expiry.
- UTC-safe CAD device-code timestamps.
- Project resubmission preserves the previous title and notes.
- Legacy test fixtures now declare supervisor intent explicitly.

### Test support

- Synthetic JPEG fixtures in `e2e/fixtures/`.
- Exact-run cleanup expanded for project files, revisions, review logs, submissions, and certificates.
- Disposable synthetic Course Admin account created and deleted within the test.
- Safe DB checks remain restricted to `academy_e2e_test`.

## Files Created

- `ACADEMY_REMAINING_E2E_ACCEPTANCE_REPORT.md`
- `e2e/student/graduation-project-lifecycle.spec.ts`
- `e2e/course-admin/course-admin-assignment.spec.ts`
- `e2e/security/cad-device-oauth.spec.ts`
- `e2e/security/session-expiration.spec.ts`
- `e2e/fixtures/project-1.jpg` … `project-4.jpg`
- `e2e/fixtures/not-image.txt`
- `database/migrations/2026_11_27_000022_add_is_supervisor_to_users_table.php`
- this report

## Files Modified

- `app/Models/User.php`
- `app/Services/RoundService.php`
- `app/Http/Controllers/Api/V1/Admin/UserManagementController.php`
- `app/Http/Controllers/Api/V1/AcademyApiController.php`
- `app/Http/Controllers/Api/V1/AutocadAuthController.php`
- `app/Http/Controllers/Api/V1/SketchupAuthController.php`
- `app/Providers/AppServiceProvider.php`
- `config/database.php`
- `database/factories/UserFactory.php`
- `templet/src/app/api/auth/login/route.ts`
- `templet/src/app/user/rounds/[roundUuid]/project/page.tsx`
- `playwright.config.ts`
- `e2e/helpers/db.ts`
- Legacy PHPUnit fixtures for explicit supervisor role
- `tests/Feature/AcademyFrontendTest.php` (corrected UUID query assertion)

## Files Deleted

None.

## Database and API Changes

- New migration: `users.is_supervisor` (explicit role).
- Applied only to the isolated `academy_e2e_test` database.
- No destructive migration/seeder/truncation was run.
- API behavior: revoked course admins remain scoped admins with no course access; they no longer become global supervisors implicitly.
- API behavior: browser login tokens now expire according to `SESSION_LIFETIME`.

## Testing and Validation

| Check | Result |
|---|---:|
| Full Playwright desktop+mobile | **119/119 PASS** |
| Laravel PHPUnit | **301/301 PASS**, 1586 assertions |
| Next.js TypeScript | **PASS** |
| E2E TypeScript | **PASS** |
| Next.js production build | **PASS**, 43 routes |

Commands:
- `npx playwright test --reporter=list,html,json`
- `php artisan test --colors=never`
- `node templet/node_modules/typescript/bin/tsc --noEmit -p templet/tsconfig.json`
- `node templet/node_modules/typescript/bin/tsc --noEmit -p tsconfig.e2e.json`
- `npm run build` (in `templet`)

## Known Issues and Limitations

- SketchUp live HTTPS device-code exchange is BLOCKED without a real TLS endpoint.
- Real desktop AutoCAD/SketchUp client integration was not exercised.
- S3/Contabo intentionally skipped.
- Browser OAuth approval pages were exercised via the BFF/API contract; the full production reverse-proxy HTTPS path remains environment-dependent.

## Remaining Work

1. Execute SketchUp device-code exchange against a TLS-backed staging endpoint.
2. Optionally run the real AutoCAD/SketchUp desktop clients against staging.
3. Re-run the suite in CI against a clean disposable MySQL instance.

## Final Status

PASS for all deterministic local acceptance scenarios; one live HTTPS integration explicitly BLOCKED. No commit, push, or production change performed.
