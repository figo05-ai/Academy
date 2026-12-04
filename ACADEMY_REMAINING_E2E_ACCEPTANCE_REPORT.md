# ACADEMY_REMAINING_E2E_ACCEPTANCE_REPORT

**Date:** 2026-11-27  
**Branch:** `feat/rebuild-academy-admin-experience`  
**Commit before/after:** `b8ade6dbef58ebbb0f9aab3a631f8f75f1c7db01` (unchanged; no commit/push)  
**Environment:** Next.js 16.4.6 production build + Laravel API + isolated MySQL `academy_e2e_test`  
**Browser:** Chromium via Playwright 1.65.1 — Desktop 1440×900 and Pixel 5 (393×727)

## 1. Final Result

| Metric | Result |
|---|---:|
| Total Playwright tests in final full run | **119** |
| Passed | **119** |
| Failed | **0** |
| Flaky | **0** |
| Skipped | **0** |
| Rate-limited retries inside CAD OAuth suite | Handled by waiting for `Retry-After`; no assertion bypass |
| Duration | 236.95 seconds |

Previous baseline was **96/96**. The new total is **119/119** because the four new suites add 23 executed test cases across desktop/mobile.

## 2. Pre-Execution Verification

- Repository root: `/mnt/Felo/Projects/Academy`.
- Branch: `feat/rebuild-academy-admin-experience`.
- Existing working tree had many pre-existing uncommitted changes; they were preserved.
- Timestamped backup: `/tmp/academy-remaining-e2e-backup-20261127-192505`.
- Laravel `DB_DATABASE=academy_e2e_test`; all DB helpers call `SELECT DATABASE()` and refuse other databases.
- Production database `academy_migrated_v1` / restored production data was **not** accessed for destructive operations.
- No `migrate:fresh`, `db:wipe`, `truncate`, seeder, or broad deletion was used.
- S3/Contabo was not configured or tested.
- Test uploads were synthetic JPEGs in `e2e/fixtures/`.

## 3. Graduation Project Lifecycle

File: `e2e/student/graduation-project-lifecycle.spec.ts`

| Test | Desktop | Mobile |
|---|---:|---:|
| `student page validates, previews, removes and submits project images` | PASS | PASS |
| `course admin views, rejects with feedback, and student resubmits a new revision` | PASS | PASS |
| `supervisor approves, publishes, gallery reflects it, and unpublish removes it` | PASS | PASS |
| `unauthorized users cannot review or moderate a project` | PASS | PASS |

Verified:
- Eligible active project round with explicit requirements created through API.
- Required + optional image upload through the real student UI.
- Preview of all selected files.
- Removing one image before submission.
- Backend required/optional count enforcement.
- `student_project_submissions` row: `status=submitted`, `current_revision_number=1`.
- `project_submission_files`: 4 rows with required/optional slot assignment.
- Pending review blocks resubmission (422).
- Admin review page displays uploaded images and revision history.
- Reject with feedback persisted in `project_review_logs`.
- Student resubmitted revision 2 through the browser after seeing feedback.
- Approval + publication used the cover from the **latest** revision.
- Public gallery API and browser page showed the project while published.
- Unpublish removed it from API and browser.
- Student/guest moderation attempts were rejected.

**Bug found and fixed:** resubmission form reset the project title to the requirement title, losing the student's previous title. Fixed in `templet/src/app/user/rounds/[roundUuid]/project/page.tsx` by prefilling the latest revision title/notes.

## 4. Course Admin Assignment Lifecycle

File: `e2e/course-admin/course-admin-assignment.spec.ts`

| Test | Status |
|---|---:|
| `supervisor assigns the admin and MySQL persists the assignment` | PASS |
| `assigned admin sees the course and round; unassigned course is 403` | PASS |
| `assigned admin has scoped project/certificate operations but not global supervisor operations` | PASS |
| `removal immediately revokes the existing session and new login has no admin access` | PASS |
| `a revoked course admin cannot regain access with the old bearer token` | PASS |

Verified:
- Disposable synthetic admin created with a verified bcrypt hash and deleted afterward.
- Assignment persisted in `admin_course_assignments`.
- Audit row `course_admin_assigned` created.
- Assigned admin sees assigned course/round and scoped project/certificate endpoints.
- Unassigned course returns 403.
- Global operations return 403: create course, user directory, audit logs, queue.
- Assignment removed through the real supervisor API.
- Existing browser session immediately receives 403 for the former course/round.
- Old bearer token cannot regain course access.

**Critical security bug found and fixed:** removing a course assignment used to make `isSupervisor()` true automatically because it was defined as “admin with no assignments.” A revoked Course Admin could therefore become a global supervisor. Fixed with explicit `users.is_supervisor` column, backfill, model method, assignment demotion, and explicit test fixtures.

## 5. AutoCAD / SketchUp Device-Code OAuth

File: `e2e/security/cad-device-oauth.spec.ts`

| Test | Status |
|---|---:|
| `AutoCAD: pending, approve, exchange, single-use and DB association` | PASS |
| `AutoCAD: invalid, expired and cancelled requests are rejected` | PASS |
| `SketchUp: HTTPS-only device endpoints reject plain HTTP (live integration BLOCKED)` | PASS for HTTP rejection; **live HTTPS flow BLOCKED** |
| `unauthenticated browser approval is rejected` | PASS |

Verified for AutoCAD:
- Device start returns `device_code`, `user_code`, `interval`, `expires_in`, verification URI.
- Pending polling returns `202 AUTHORIZATION_PENDING`.
- Wrong verifier returns `400 DEVICE_EXPIRED`.
- Browser verification page/API accepts a valid code.
- Authenticated approval persists `user_id`.
- Exchange returns a bearer token, `device_bound=true`.
- Token row associated with the synthetic student.
- Reuse of the consumed code returns 400.
- Invalid, cancelled, and expired requests are rejected.

**Bug found and fixed:** device expiry timestamps were affected by the MySQL session timezone (`SYSTEM`/EET vs Laravel UTC), making fresh codes appear expired. Fixed by enforcing UTC on MySQL connections and writing CAD device timestamps consistently. A portable Carbon representation is retained so SQLite-based PHPUnit continues to pass.

**SketchUp limitation:** its device endpoints require a real secure HTTPS request (`$request->isSecure()`); local HTTP cannot satisfy that. The suite verifies the correct HTTP rejection and marks the full HTTPS provider/device exchange **BLOCKED**, not PASS. No mocked HTTPS was reported as a live integration.

## 6. Session Expiration

File: `e2e/security/session-expiration.spec.ts`

| Test | Desktop | Mobile |
|---|---:|---:|
| `expired browser token is rejected by BFF and protected pages redirect` | PASS | PASS |
| `expired cookie value cannot restore an authenticated session` | PASS | PASS |
| `supervisor and course admin permissions remain correct after reauthentication` | PASS | PASS |

Verified:
- Login through BFF creates HttpOnly, SameSite=Lax session cookie.
- Protected student API returns 200 before expiry.
- The synthetic user's newest token was expired in the isolated DB.
- `/api/auth/me` and `/api/v1/student/dashboard` return 401 after expiry.
- Protected student page redirects to `/signin`.
- Expired cookie value cannot restore a session.
- Fresh login creates a working new session.
- Supervisor retains global access; Course Admin remains scoped and still gets 403 on global user management.

**Bug found and fixed:** browser tokens had `expires_at=NULL` and the cookie lasted 30 days while `SESSION_LIFETIME=120`, so sessions never actually expired. Fixed by issuing browser tokens with a finite lifetime from `config('session.lifetime')` and aligning cookie `maxAge` to that lifetime.

## 7. Backend and Database Verification

Final isolated DB checks confirmed:
- Project submission rows, revisions, files, review logs, publication state.
- Course-admin assignment rows and their removal.
- Certificate issuance from approved project flow (where applicable).
- CAD device request rows, user association, consumed state.
- Expired token rejection.
- Audit rows for assignment/review/publication/license/session-sensitive operations.
- `failed_jobs=0`, `pending_jobs=0` after the final run.
- Leftover synthetic probe courses/submissions removed by exact ownership.

No production DB rows were read for destructive operations or modified.

## 8. Quality Gates

| Gate | Command | Result |
|---|---|---:|
| Full Playwright (desktop+mobile) | `npx playwright test --reporter=list,html,json` | **119/119 PASS** |
| Laravel PHPUnit | `php artisan test --colors=never` | **301/301 PASS**, 1586 assertions |
| Next.js TypeScript | `node templet/node_modules/typescript/bin/tsc --noEmit -p templet/tsconfig.json` | **PASS** |
| E2E TypeScript | `node templet/node_modules/typescript/bin/tsc --noEmit -p tsconfig.e2e.json` | **PASS** |
| Next.js production build | `npm run build` in `templet` | **PASS**, 43 routes |

## 9. Defects and Fixes Applied

1. **Course assignment revocation privilege escalation** — removed implicit supervisor promotion; added explicit supervisor role.
2. **Session expiration not enforced** — finite browser token lifetime + cookie lifetime.
3. **CAD device codes expiring immediately** — MySQL UTC alignment and consistent timestamp handling.
4. **Project resubmission lost custom title/notes** — prefill latest revision data.
5. **Legacy test fixture semantics** — explicit `is_supervisor` for intended supervisors; course admins remain scoped.
6. **Legacy redirect assertion false positive** — compare actual `id` query parameter, not substring inside UUID.
7. **PHPUnit SQLite portability** — no MySQL-only `NOW() + INTERVAL` in shared code path; safe UTC listener is guarded.

## 10. Browser Coverage

- Chromium Desktop: all 119 tests’ applicable desktop cases.
- Pixel 5 mobile: public, student, graduation-project, and session-expiration suites.
- Course-admin assignment and CAD device OAuth are desktop/API-oriented and not duplicated on mobile.

## 11. Remaining External Dependencies / BLOCKED

- **SketchUp live HTTPS device-code exchange:** BLOCKED; requires real TLS endpoint or trusted reverse proxy. HTTP rejection was verified.
- **Real AutoCAD/SketchUp desktop client integration:** not executed; browser/API contract and DB persistence were verified.
- **Contabo S3:** intentionally skipped per instruction.
- No commits, pushes, deployments, or production data changes.

## 12. Artifacts

- HTML report: `playwright-report/index.html`
- Final JSON: `playwright-report/remaining-acceptance-results.json`
- Backup: `/tmp/academy-remaining-e2e-backup-20261127-192505`
- Failure artifacts from intermediate runs: `test-results/` (final full run had zero failures)

## 13. Current Uncommitted Changes (task-related)

Modified:
- `app/Http/Controllers/Api/V1/AcademyApiController.php`
- `app/Http/Controllers/Api/V1/AutocadAuthController.php`
- `app/Http/Controllers/Api/V1/SketchupAuthController.php`
- `app/Models/User.php`
- `app/Providers/AppServiceProvider.php`
- `app/Services/RoundService.php`
- `config/database.php`
- `database/factories/UserFactory.php`
- `templet/src/app/api/auth/login/route.ts`
- `templet/src/app/user/rounds/[roundUuid]/project/page.tsx`
- `playwright.config.ts`
- several legacy PHPUnit fixtures (explicit supervisor role)

Added:
- `database/migrations/2026_11_27_000022_add_is_supervisor_to_users_table.php`
- `e2e/student/graduation-project-lifecycle.spec.ts`
- `e2e/course-admin/course-admin-assignment.spec.ts`
- `e2e/security/cad-device-oauth.spec.ts`
- `e2e/security/session-expiration.spec.ts`
- `e2e/fixtures/*`
- this report

The branch and HEAD remain unchanged; no commit or push was performed.

## 14. Final Gate

**PASS for all deterministic, locally reproducible acceptance scenarios.**  
**One explicit BLOCKED item remains:** live SketchUp HTTPS device-code exchange. Do not declare that live integration verified until a TLS-backed environment is tested.

Awaiting owner approval before any commit, deployment, or further feature work.
