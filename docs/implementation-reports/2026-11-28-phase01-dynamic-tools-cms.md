# Phase 01 — Dynamic Tools CMS, Activation & Licensing

**Date:** 2026-11-28  
**Repository:** `/mnt/Felo/Projects/Academy`  
**Branch:** `feat/rebuild-academy-admin-experience`  
**Commit / push:** Not performed (explicitly out of scope).

## 1. Executive Summary

Phase 01 is implemented locally on the existing application without using Blade or replacing the existing licensing engines.

The work adds:

- A database-backed Tools CMS with additive migrations.
- A unified administrative editor for all tools and all content sections.
- Secure installer/image uploads through Laravel storage.
- Dynamic public catalog and `/tools/[slug]` detail pages.
- A shared sticky-sidebar tool detail component for desktop, disabled on mobile.
- Activation-provider adapters that call the real AutoCAD, SketchUp, and Maxtree services.
- A licensing/device administration dashboard.
- Explicit tool-management permission for system administrators while keeping Global Supervisor licensing authority.
- An authenticated draft-preview route using the real public components.
- Legacy content import without deleting or overwriting existing records.

**Overall result:** PASS for the implemented local scope. The final gates were:

- Laravel PHPUnit: **318 passed / 318**, **1,677 assertions**.
- Next.js TypeScript: **PASS**.
- E2E TypeScript: **PASS**.
- Next.js production build: **PASS**.
- Phase 01 Playwright suite: **10 passed / 10**.
- Public desktop/mobile sticky checks: **PASS**.
- AutoCAD, SketchUp, and Maxtree activation journeys: **PASS** against the real application services.

Two deployment actions remain owner-controlled and were **not executed**: applying the additive migrations to the owner's configured MySQL database, and running `storage:link` / verifying the production storage mount. Those are marked **BLOCKED — pending owner approval**, not failed implementation.

## 2. Original Task and Scope

The requested phase required extending the Academy so administrators can manage tools without source changes, while preserving:

- Existing URLs `/tools/autocad`, `/tools/sketchup`, and `/tools/maxtree`.
- Existing users, licenses, device authorization, tokens, downloads, and history.
- The approved RTL green/cream visual design.
- The two-column sticky-sidebar behavior.
- The Next.js BFF authentication boundary.
- Laravel's authorization and audit conventions.

The implementation deliberately does not:

- Use Laravel Blade for new functionality.
- Store arbitrary unsanitized HTML.
- Replace a licensing provider with a fake activation flow.
- Delete existing tool or license records.
- Modify certificate templates or generation.
- Commit, push, create branches, or perform GitHub operations.

## 3. Implementation Details

### 3.1 Backend CMS

- Added additive tables for tools, versions, specifications, features, installation steps, FAQs, media, custom content sections, activation configuration, activation events, and download events.
- Added `Tool` and related Eloquent models, including public UUID/slug resolution.
- Added `SaveToolRequest` validation, with duplicate-slug rejection and provider capability validation.
- Added `ToolContentService` for transactional create/update, ordered content replacement, status transitions, and audit logging.
- Added `ToolFileService` for safe server filenames, SHA-256 checksums, image/installer validation, storage disk abstraction, and reference-aware replacement.
- Added `LegacyToolImporter` and `academy:import-legacy-tools`.
- Added `ToolController`, `ToolVersionsController`, `ToolImageController`, `ToolMediaController`, `ToolActivationController`, and public `ToolsPublicController`.
- Added `ToolPolicy` and `ToolVersionPolicy`.
- Registered the policies in `AppServiceProvider`.

### 3.2 Licensing and Activation

The existing engines are preserved and wrapped, not rewritten:

| Tool | Actual provider behavior | Supported admin capabilities |
|---|---|---|
| AutoCAD / Maktabat | Device-code pairing, verifier exchange, device-bound Sanctum token, license/expiry checks | Pairing approval/rejection, device revocation, license update/deactivate/reactivate, history |
| SketchUp | Device-code pairing, verifier exchange, device-bound Sanctum token, HTTPS-only protocol | Pairing approval/rejection, device revocation, license update/deactivate/reactivate, history |
| Maxtree | Credential login, live license check, scoped Sanctum token; no device-pairing table | License update/deactivate/reactivate, token revocation on deactivation, history |

- Added `ActivationProvider`, `AbstractActivationProvider`, `ActivationProviderRegistry`, and provider adapters for `none`, `autocad`, `sketchup`, and `maxtree`.
- Provider capabilities are declared and enforced; unsupported flags are rejected rather than simulated.
- The public generic device-authorization endpoints resolve through the configured provider.
- Provider secrets and signing keys are not stored in CMS content fields.

### 3.3 Authorization

- Global Supervisors retain full tools, activation, device, and global license access.
- System administrators receive tools access only through `can_manage_tools`, assigned explicitly by a supervisor.
- Course Admins do **not** gain global tools permissions automatically.
- Students receive no administrative access.
- Sensitive global licensing and device actions remain Supervisor-only.
- The BFF now forwards a supplied scoped plugin Bearer token only on the existing plugin license/status and logout routes; browser admin calls continue to use the HttpOnly BFF cookie.
- Forwarded proxy headers are preserved so HTTPS-only plugin endpoints validate the original scheme correctly.
- Trusted proxies are configured only through `TRUSTED_PROXIES`; the default is empty.

### 3.4 File Storage and Downloads

- Installer files use the private `local` disk by default under `tools/<uuid>/releases`.
- Public images use the configured public disk under `tools/<uuid>/logo`, `cover`, or `media`.
- Filenames are generated server-side; extensions and MIME types are validated.
- SHA-256 and file size are calculated after upload.
- Installer downloads are authorized through the public tool/version endpoint and record download events.
- File deletion is reference-aware; historical versions are archived rather than destructively removed when they have download history.
- Existing AutoCAD, SketchUp, and Maxtree download routes remain intact for backward compatibility.

### 3.5 Frontend

- Added `/admin/academy/tools`.
- Added `/admin/academy/tools/new`.
- Added `/admin/academy/tools/[toolUuid]`.
- Added `/admin/academy/tools/[toolUuid]/activation`.
- Added `/admin/academy/tools/[toolUuid]/preview`.
- Replaced static tool data usage with server-fetched CMS data.
- Preserved `/tools` and `/tools/[slug]` URLs.
- Added generic compatibility pages:
  - `/tools/[slug]/activation`
  - `/tools/[slug]/authorize`
  - `/tools/[slug]/authorized`
- Retained the existing `/autocad/authorize` and `/sketchup/authorize` flows.
- Added a shared `ToolIcon` and reusable detail/card components.
- Preserved the approved card, hero, feature, installation, technical-specification, and licensing visual hierarchy.

### 3.6 Sticky Sidebar

- Desktop uses CSS `position: sticky` with a `112px` viewport offset.
- The tool detail wrapper no longer creates an internal vertical scroll container.
- The sidebar stops at the parent section boundary and does not overlap the footer.
- At widths below `992px`, sticky positioning is disabled and the layout returns to natural vertical order.
- The admin preview uses a taller offset so its warning banner does not cover the sidebar.

## 4. Files Created

### Backend

- `app/Http/Controllers/Api/V1/Admin/ToolsController.php`
- `app/Http/Controllers/Api/V1/Admin/ToolVersionsController.php`
- `app/Http/Controllers/Api/V1/Admin/ToolImageController.php`
- `app/Http/Controllers/Api/V1/Admin/ToolMediaController.php`
- `app/Http/Controllers/Api/V1/Admin/ToolActivationController.php`
- `app/Http/Controllers/Api/V1/ToolsPublicController.php`
- `app/Http/Controllers/Api/V1/ToolActivationPublicController.php`
- `app/Http/Requests/Admin/Tools/SaveToolRequest.php`
- `app/Models/Tool.php`
- `app/Models/ToolVersion.php`
- `app/Models/ToolSpecification.php`
- `app/Models/ToolFeature.php`
- `app/Models/ToolInstallationStep.php`
- `app/Models/ToolFaq.php`
- `app/Models/ToolMedia.php`
- `app/Models/ToolContentSection.php`
- `app/Models/ToolActivationConfig.php`
- `app/Models/ToolActivationEvent.php`
- `app/Models/ToolDownloadEvent.php`
- `app/Policies/ToolPolicy.php`
- `app/Policies/ToolVersionPolicy.php`
- `app/Services/Tools/ToolContentService.php`
- `app/Services/Tools/ToolFileService.php`
- `app/Services/Tools/LegacyToolImporter.php`
- `app/Services/Tools/ActivationProviderRegistry.php`
- `app/Services/Tools/Providers/ActivationProvider.php`
- `app/Services/Tools/Providers/AbstractActivationProvider.php`
- `app/Services/Tools/Providers/NoActivationProvider.php`
- `app/Services/Tools/Providers/AutocadActivationProvider.php`
- `app/Services/Tools/Providers/SketchupActivationProvider.php`
- `app/Services/Tools/Providers/MaxtreeActivationProvider.php`
- `app/Console/Commands/ImportLegacyToolsCommand.php`
- `config/tools.php`

### Migrations

- `database/migrations/2026_11_28_000023_create_tools_cms_tables.php`
- `database/migrations/2026_11_28_000024_add_tool_management_permission_to_users_table.php`

### Frontend

- `templet/src/lib/tools.ts`
- `templet/src/lib/tools-admin.ts`
- `templet/src/components/tools/ToolIcon.tsx`
- `templet/src/components/admin/tools/ToolFormPrimitives.tsx`
- `templet/src/components/admin/tools/ToolListTable.tsx`
- `templet/src/components/admin/tools/ToolEditor.tsx`
- `templet/src/components/admin/tools/ToolVersionManager.tsx`
- `templet/src/components/admin/tools/ToolActivationDashboard.tsx`
- `templet/src/app/admin/academy/tools/page.tsx`
- `templet/src/app/admin/academy/tools/new/page.tsx`
- `templet/src/app/admin/academy/tools/[toolUuid]/page.tsx`
- `templet/src/app/admin/academy/tools/[toolUuid]/activation/page.tsx`
- `templet/src/app/admin/academy/tools/[toolUuid]/preview/page.tsx`
- `templet/src/app/tools/[slug]/activation/page.tsx`
- `templet/src/app/tools/[slug]/authorize/page.tsx`
- `templet/src/app/tools/[slug]/authorized/page.tsx`

### Tests and Evidence

- `tests/Feature/ToolsCmsTest.php`
- `tests/Feature/ToolsPermissionTest.php`
- `e2e/tools/tools-public.spec.ts`
- `e2e/tools/tools-admin.spec.ts`
- `e2e/tools/tools-activation-providers.spec.ts`
- `e2e/fixtures/phase01-installer.exe`
- `screenshots/phase01-tools/` (14 screenshots)

## 5. Files Modified

- `app/Models/User.php`
- `app/Providers/AppServiceProvider.php`
- `app/Http/Controllers/Api/V1/AcademyApiController.php`
- `app/Http/Controllers/Api/V1/Admin/UserManagementController.php`
- `bootstrap/app.php`
- `routes/api.php`
- `templet/src/app/tools/page.tsx`
- `templet/src/app/tools/[slug]/page.tsx`
- `templet/src/components/tools/ToolCardsSection.tsx`
- `templet/src/components/tools/ToolDetailHero.tsx`
- `templet/src/components/tools/ToolDetailContent.tsx`
- `templet/src/components/admin/AdminNavigation.tsx`
- `templet/src/app/admin/academy/users/page.tsx`
- `templet/src/app/globals.css`
- `templet/src/lib/api.ts`
- `templet/src/app/api/v1/[...path]/route.ts`
- `playwright.config.ts`

## 6. Files Deleted

No existing application source files were deleted as part of Phase 01.

Five accidental backslash-named duplicate model artifacts created during implementation were removed after verification; the correct namespaced model files remain.

## 7. Database and API Changes

### Migrations

Two additive migrations were added:

1. CMS tables for dynamic tools and all supported content/version/activation/history data.
2. `users.can_manage_tools`, default `false`, for explicit system-administrator tools access.

No destructive migration command was used.

### Public API endpoints

- `GET /api/v1/tools`
- `GET /api/v1/tools/{slug}`
- `GET /api/v1/tools/{slug}/preview`
- `GET /api/v1/tools/{slug}/versions/{version}/download`

### Admin API endpoints

- `GET /api/v1/admin/tools`
- `POST /api/v1/admin/tools`
- `GET /api/v1/admin/tools/{tool}`
- `PUT /api/v1/admin/tools/{tool}`
- `POST /api/v1/admin/tools/reorder`
- `POST /api/v1/admin/tools/import-legacy`
- `POST /api/v1/admin/tools/{tool}/publish`
- `POST /api/v1/admin/tools/{tool}/unpublish`
- `POST /api/v1/admin/tools/{tool}/archive`
- `POST /api/v1/admin/tools/{tool}/restore`
- `POST /api/v1/admin/tools/{tool}/versions`
- `PUT /api/v1/admin/tools/{tool}/versions/{version}`
- `DELETE /api/v1/admin/tools/{tool}/versions/{version}`
- `POST /api/v1/admin/tools/{tool}/images/{kind}`
- `POST /api/v1/admin/tools/{tool}/media`
- `GET /api/v1/admin/tools/{tool}/activation`
- `PUT /api/v1/admin/tools/{tool}/activation`
- `PUT /api/v1/admin/tools/{tool}/activation/users/{user}/license`
- `POST /api/v1/admin/tools/{tool}/activation/deactivate`
- `POST /api/v1/admin/tools/{tool}/activation/reactivate`
- `POST /api/v1/admin/tools/{tool}/activation/requests/{requestId}/approve`
- `POST /api/v1/admin/tools/{tool}/activation/requests/{requestId}/reject`
- `POST /api/v1/admin/tools/{tool}/activation/devices/{requestId}/revoke`

### Authenticated generic activation endpoints

- `GET /api/v1/tools/{slug}/activation/device-code/verify`
- `POST /api/v1/tools/{slug}/activation/approve`
- `POST /api/v1/tools/{slug}/activation/reject`

## 8. Authorization Changes

- Added explicit `can_manage_tools` permission.
- Global Supervisor: full access.
- Explicit system administrator: tools content/version/publish access as granted.
- Global license/device administration: Global Supervisor only.
- Course Admin: no automatic tools permission.
- Students: no administrative access.
- Added audit logging for creation, updates, uploads, publishing, archiving, media/image changes, version changes, license changes, device approval/rejection/revocation, and activation events.

## 9. Existing Licensing Flows Preserved

- AutoCAD device authorization routes and token ability remain active.
- SketchUp device authorization routes and token ability remain active.
- Maxtree credential login/token flow remains active.
- Existing admin user/license endpoints remain active.
- Existing license tables were not replaced or migrated destructively.
- Existing AutoCAD/SketchUp/Maxtree download routes remain available.
- The original 93 licensing/download tests passed unchanged before and after the adapters were added.

## 10. Testing and Validation Results

### PASS — Laravel PHPUnit

Command:

```bash
XDG_CONFIG_HOME=/tmp/codex-psysh php artisan test
```

Result:

- Tests: **318 passed**
- Assertions: **1,677**
- Failures: **0**

Phase 01 targeted tests:

```bash
XDG_CONFIG_HOME=/tmp/codex-psysh php artisan test --filter='(ToolsCmsTest|ToolsPermissionTest)'
```

Result:

- Tests: **17 passed**
- Assertions: **91**
- Failures: **0**

Coverage included:

- Tool create/update.
- Duplicate slug rejection.
- Upload validation and unauthorized uploads.
- Publishing/unpublishing.
- Archive/restore.
- Public visibility.
- Download authorization and download history.
- Provider association.
- AutoCAD/SketchUp/Maxtree license operations.
- Device revocation.
- Audit logging.
- IDOR protection.
- Explicit permission and role separation.

### PASS — TypeScript

```bash
cd templet && npx tsc --noEmit
npx tsc -p tsconfig.e2e.json --noEmit
```

Both completed with no reported errors.

### PASS — Next.js production build

```bash
cd templet && npm run build
```

Result: production build completed successfully; the route table includes:

- `/admin/academy/tools`
- `/admin/academy/tools/[toolUuid]`
- `/admin/academy/tools/[toolUuid]/activation`
- `/admin/academy/tools/[toolUuid]/preview`
- `/tools`
- `/tools/[slug]`
- `/tools/[slug]/activation`
- `/tools/[slug]/authorize`
- `/tools/[slug]/authorized`

### PASS — Playwright Phase 01 suite

Command:

```bash
BASE_URL=https://127.0.0.1:3443 IGNORE_HTTPS_ERRORS=true \
npx playwright test e2e/tools --project=chromium-desktop --reporter=line
```

Result: **10 passed**, 0 failed.

Executed scenarios:

1. Supervisor reaches tools management.
2. Create a new tool with full content, uploads, preview, and version.
3. Publish the new tool, confirm it appears publicly, and download it.
4. Activation dashboard shows real device/license data.
5. Catalog and all three legacy URLs render database content.
6. Desktop sticky sidebar remains at the correct viewport position.
7. Right column scrolls while sidebar remains visible.
8. Sidebar stops before the footer.
9. Mobile disables sticky and has no horizontal overflow.
10. AutoCAD, SketchUp, and Maxtree real-provider activation journeys.

### PASS — Real activation provider verification

- AutoCAD: device start → approval → verifier exchange → scoped token → live status → admin device revocation → token rejection.
- SketchUp: device start → approval → verifier exchange → device-bound live status.
- Maxtree: credential login → scoped token → live license status → activation history query.

### Testing isolation

- PHPUnit used the repository's isolated SQLite in-memory test database.
- Browser verification used the temporary SQLite database `/tmp/academy_phase01.sqlite`.
- No production database was accessed or modified.
- No `migrate:fresh`, `db:wipe`, truncation, or destructive replacement was used.
- Temporary servers/proxy were stopped after verification.
- The owner's existing processes on ports `3000` and `8000` were left untouched.

## 11. Screenshots

All screenshots are stored in `screenshots/phase01-tools/`:

- `admin-tools-index.png`
- `admin-tool-editor.png`
- `admin-tool-versions.png`
- `admin-activation-dashboard.png`
- `admin-draft-preview.png`
- `public-tools-index.png`
- `public-autocad.png`
- `public-sketchup.png`
- `public-maxtree.png`
- `public-new-tool.png`
- `sticky-desktop-top.png`
- `sticky-desktop-scrolled.png`
- `sticky-desktop-footer.png`
- `sticky-mobile-top.png`

The reference images in `/home/figo/Desktop/Felo/Projects/Academy/photo/` were inspected and left unchanged.

## 12. Known Issues and Limitations

- **BLOCKED — deployment migration:** the additive migrations have not been applied to the owner's configured MySQL database. This requires owner approval because it changes the production-oriented schema.
- **BLOCKED — production storage mount:** public image URLs depend on the configured storage disk and existing `storage:link`/server mount. Local filesystem verification passed; the deployed disk/mount still requires owner verification.
- **NOT TESTED — external provider credentials:** no real external vendor credentials or production signing keys were used. Verification exercised the project's real local provider services and database state.
- **NOT TESTED — production HTTPS/domain behavior:** the BFF `Secure` cookie path was verified over isolated local HTTPS. Production domain/cookie configuration still needs deployment smoke testing.
- The existing owner development backend on port `8000` predates these migrations and therefore cannot serve the new tools tables until the migrations are applied or it is restarted against an updated database.
- No commit or push was performed.

## 13. Remaining Work

1. Obtain owner approval to apply the two additive migrations to the configured MySQL database.
2. Confirm the deployment storage disk and public storage link/mount.
3. Run an authenticated post-deployment smoke test on the real HTTPS domain:
   - Admin tools index/editor.
   - One draft preview.
   - One publish/download.
   - AutoCAD, SketchUp, and Maxtree provider status checks.
4. Preserve and monitor existing license/device records after deployment.

## 14. Recommended Next Steps

- Review this report and the `screenshots/phase01-tools/` evidence.
- Approve the additive migrations for the configured environment.
- Re-run the licensing regression suite after deployment.
- Keep all current uncommitted user work intact.
- Do not begin the next-phase general Admin/Student UI/UX audit until this deployment verification is acknowledged.
