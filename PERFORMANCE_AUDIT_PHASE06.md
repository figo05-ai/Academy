# PHASE 06 — Latency Investigation & Performance Optimization

Date: 2026-12-02  
Environment: Laravel 13 / PHP 8.5.12, Next.js 16.4.6 / React 19.3, MySQL 8.4.13  
Project root is on a FUSE (`fuseblk`) mount, which is relevant to the development-mode findings.

No business data, schema, migrations, seeders, page design, permissions, certificate workflows or license workflows were changed.

---

## 1. Root causes, ranked by measured impact

### 1. Turbopack dev watcher loop on the FUSE filesystem (dev mode) — critical

`npm run dev` started Next.js with Turbopack (the Next 16 default). On this FUSE mount the dev server wrote `.next/dev/trace` on every request, its watcher saw that write as a source change, sent a Fast Refresh rebuild, and the browser performed a full document reload. The next request wrote the trace again, producing an endless loop.

Evidence from the live dev server:

- One browser page produced 8 document navigations in a 5-second window (~1.6/s), and the server log recorded 656 `GET /training` reloads plus 1,232 `/api/auth/me` calls in roughly three minutes.
- Typical console output every ~120 ms: `[Fast Refresh] rebuilding` → full page reload.
- Navigation could never settle, so the site felt permanently sluggish in dev.
- Webpack dev (`next dev --webpack`) produced **1 document request in 5 seconds** and no loop.

Fix: the `dev` script now uses Webpack; `dev:turbo` remains available. `dev.sh`'s warm-up list was extended to every measured route so first-click compilation is removed from normal dev navigation.

### 2. Redundant Google Fonts `@import` (production, render-blocking) — high

`templet/public/css/style.css` imported Lexend + Inter from `fonts.googleapis.com`, although `next/font` already self-hosts both families. The extra stylesheet was render-blocking and downloaded a second copy of the fonts.

Measured waterfall (production, before): the Google CSS request started at 22 ms and finished at **316 ms**; FCP was 340–392 ms. After removing the import: FCP fell to **56–160 ms** and active load time (excluding the fixed 800 ms settle window) fell from ~350–400 ms to **76–208 ms**.

Fix: removed the `@import`; the few direct `font-family: Inter` / `'Lexend'` declarations now use the existing `--font-inter` / `--font-lexend` variables. Computed fonts still resolve to Cairo/Lexend exactly as before.

### 3. Duplicate notification requests (production, every page/mount) — high request-volume impact

`Header` renders two `NotificationsBell` instances (desktop + mobile drawer) and is remounted on every route change. Each bell fetched `/v1/notifications` on mount, so every page load made **2 identical requests**, and every client-side navigation made 2 more.

Evidence (production, before):

- Student dashboard: 5 API calls on initial load, including `notifications` twice.
- Client navigation to student dashboard: 3 API calls (2 notifications + dashboard).
- Admin certificates client navigation: 6 API calls (2 notifications + 4 data calls).

Fix: a root-level `NotificationsProvider` owns the feed for the signed-in session. Both bells share one request; route changes make **zero** notification requests; opening the bell performs one explicit refresh. Mark-read/mark-all-read continue to update the shared state.

### 4. Portfolio/gallery images served at full resolution — high on image-heavy pages

Portfolio used raw `<img>` tags with no responsive sizes, so the browser downloaded the original files. Initial portfolio payload was **1,489 KB on desktop** and **1,168 KB on mobile**.

Fix: Next.js `<Image>` with `fill`, responsive `sizes`, lazy loading (except above-the-fold previews) and `quality=90` for technical drawings. The lightbox keeps the original full-resolution `<img>` so zoom/readability is unchanged. Gallery covers/thumbnails in `/gallery` and training program cards were migrated the same way.

Result: portfolio image transfer fell to **391 KB desktop (−73.7%)** and **76 KB mobile (−93.5%)**.

### 5. Student dashboard legacy-course N+1 — medium (scales with courses)

The dashboard ran a `Session` query and re-read `session_user` for every legacy course. With one course it executed 10 domain queries. Fix: one `withCount('sessions')` query plus one completed-session query, and the active-course count derived from the same collection. Query count is now **7** for the same data and no longer grows by two queries per course.

---

## 2. Desktop production before/after

Conditions: Chromium 1.65, 1440×900, headless, fresh browser context per sample, production build (`next start`), 3 samples per route, median reported. `Wall` includes a fixed 800 ms settle window used for every sample; `Load` is the real navigation-to-load time. Same machine, same database, same backend port during each run.

| Route | Before wall (ms) | After wall (ms) | Improvement | Before load (ms) | After load (ms) |
|---|---:|---:|---:|---:|---:|
| Homepage | 1203 | 949 | **21.1%** | 402 | 148 |
| Training | 1183 | 1008 | **14.8%** | 382 | 208 |
| Courses | 1180 | 934 | **20.8%** | 379 | 132 |
| Portfolio | 1182 | 927 | **21.6%** | 381 | 123 |
| Tools | 1160 | 905 | **22.0%** | 359 | 104 |
| Student Dashboard | 1168 | 899 | **23.0%** | 368 | 98 |
| Admin Dashboard | 1196 | 877 | **26.7%** | 395 | 76 |
| Certificate Verify | 1152 | 887 | **23.0%** | 351 | 86 |
| Student Profile | 1204 | 904 | **24.9%** | 403 | 103 |
| Student Certificates | 1201 | 930 | **22.6%** | 400 | 129 |
| Admin Courses | 1196 | 882 | **26.3%** | 395 | 81 |
| Admin Certificates | 1180 | 899 | **23.8%** | 379 | 98 |
| Admin Tools | 1174 | 894 | **23.9%** | 374 | 93 |

Representative paint metrics:

| Route | FCP before → after | LCP before → after |
|---|---|---|
| Homepage | 388 → **116 ms** | 908 → **124 ms** |
| Training | 364 → **160 ms** | 952 → **160 ms** |
| Courses | 360 → **104 ms** | 532 → **240 ms** |
| Portfolio | 364 → **104 ms** | 448 → **104 ms** |
| Tools | 344 → **60 ms** | 892 → **176 ms** |
| Student Dashboard | 348 → **92 ms** | 936 → **348 ms** |
| Admin Dashboard | 376 → **56 ms** | 628 → **300 ms** |

Client-side navigation (real `next/link` click, desktop, 3 samples, median; wall includes the same 800 ms settle):

| Route | Before wall | After wall | URL change before → after |
|---|---:|---:|---:|
| Courses | 864 | 866 | 61 → 65 ms |
| Student Dashboard | 877 | 860 | 75 → 58 ms |
| Admin Dashboard | 866 | 875 | 64 → 74 ms |
| Admin Certificates | 854 | 845 | 53 → 44 ms |
| Admin Tools | 843 | 845 | 41 → 44 ms |

Client navigation was already fast (~40–75 ms to URL change) because Next prefetches links. The gain there is **work removed**, not wall time:

| Client navigation | API calls before | API calls after |
|---|---:|---:|
| Student Dashboard | 3 | **1** |
| Admin Dashboard | 3 | **1** |
| Admin Certificates | 6 | **4** |
| Admin Tools | 3 | **1** |
| Courses | 1 | 1 |

## 3. Mobile production results

Conditions: Playwright Pixel 5 profile (393×851, DPR 2.75, touch), production build, 2 samples, same 800 ms settle. The “before” server was serving the old JavaScript bundle; note that the public `style.css` file is read live from disk, so the mobile font comparison is not used as evidence — desktop before/after is the valid font comparison.

| Route | Before wall | After wall | Before images | After images | Images |
|---|---:|---:|---:|---:|---:|
| Homepage | 923 | 929 | 41 KB | 41 KB | 0% |
| Training | 955 | 951 | 11 KB | 11 KB | 0% |
| Courses | 909 | 913 | 502 KB | 502 KB | 0% |
| Portfolio | 932 | 905 | 1168 KB | **76 KB** | **−93.5%** |
| Tools | 958 | 937 | 0 KB | 0 KB | 0% |
| Student Dashboard | 897 | 919 | 22 KB | 22 KB | 0% (API 5 → 4) |
| Admin Dashboard | 895 | 906 | 22 KB | 22 KB | 0% (API 5 → 3) |

Mobile wall times are within run-to-run noise (roughly ±3%); mobile page loads were already close to desktop in this local setup. The material mobile wins are the portfolio image payload (1,168 KB → 76 KB) and fewer API calls.

## 4. API / database findings

- Slowest endpoints observed: admin certificates list ~45–55 ms (169 certificate rows with relations + download grants), admin overview ~20–85 ms, student dashboard ~13–34 ms. None were dominant once the frontend issues were fixed.
- `EXPLAIN` on the certificates listing: 169-row full scan + filesort, finishing in well under a millisecond. No index was added because there is no measured need and schema changes were explicitly avoided.
- Admin pages intentionally make several parallel requests (certificate requests, issued certificates, claims, overview). These are different datasets, not duplicates; they were left intact.
- Authentication middleware and Sanctum token checks were not bypassed or weakened. All private endpoints remain `auth:sanctum` (+ admin middleware where applicable).
- Student dashboard legacy-course query count: **10 → 7** for the current data; the old version added 2 queries per course.

## 5. Files changed

- `templet/package.json` — `dev` uses `next dev --webpack`; added `dev:turbo`.
- `dev.sh` — expanded dev warm-up routes to all measured pages.
- `templet/src/lib/notifications-context.tsx` — new shared notifications provider.
- `templet/src/app/layout.tsx` — mounts `NotificationsProvider`.
- `templet/src/components/NotificationsBell.tsx` — consumes shared notifications state; refresh only on open.
- `templet/public/css/style.css` — removed redundant Google Fonts `@import`; mapped direct family names to next/font variables.
- `templet/src/components/portfolio/PortfolioClient.tsx` — responsive `next/image` grid/preview images; original lightbox preserved.
- `templet/src/app/gallery/page.tsx` — responsive cover/thumbnail images; lightbox original preserved.
- `templet/src/components/training/DynamicProgramCourses.tsx` — responsive course images.
- `app/Http/Controllers/Api/V1/AcademyApiController.php` — removed legacy-course N+1 while preserving response shape; operational license stats corrected (see below).
- `templet/src/app/admin/academy/page.tsx` — CAD licensing card now shows usable vs expired counts and a derived status.
- `templet/next.config.ts` — optional `NEXT_DIST_DIR` override used to build/run an isolated production instance without touching the active `.next` directory. (No runtime behavior change when unset.)

## 6. Regression validation

- Laravel: `php artisan test` → **351 passed, 1,842 assertions**.
- TypeScript: `npx tsc --noEmit` → **0 errors**.
- Production build: `npm run build` succeeded (46 routes, compiled in 10.7 s).
- Playwright desktop: auth 4/4, navigation access 4/4, site health 6/6, certificates/tools/security batch 28 passed.
- Playwright mobile: navigation access 4/4, site health 6/6.
- Two security specs could not complete because the isolated E2E database contains only one course; they require a second, unassigned course (`unassignedCourseUuid` is empty). This is a test-data precondition, not a regression from these changes. Six later tests in that batch were skipped by the fail-fast runner.
- No new console errors, hydration errors or broken images were observed on home, training, portfolio, courses, student dashboard, admin dashboard, admin courses, admin certificates, admin tools or student certificates.

## 7. Remaining bottlenecks / notes

- Next.js still prefetches visible links in production (about 20 tiny RSC requests after load). This is intentional and makes client navigation ~40–75 ms; it is not a problem in production.
- The dev server still compiles a route on its first request (2–3 s on this FUSE disk). `dev.sh` warms the measured routes, so normal navigation no longer pays that cost. Production has no compilation step.
- `style.css` and Bootstrap are still large uncompressed CSS files, but they compress to ~107 KB over the wire and changing them would risk the approved visual design, so they were left intact.
- Admin certificates still loads the full certificate list; with 169 rows it is fast. Pagination would be a feature change, not a measured performance fix, so it was not introduced.
- The active production site was not replaced; all measurements used isolated ports (3001/3002/3003) and the isolated E2E database for regression tests.

## 8. Follow-up correction — operational CAD licence counter

The dashboard previously labelled `is_active = 1` records as “active”, which included expired licences even though activation endpoints reject them. It now counts **usable** licences only (`is_active = 1` AND (`expires_at` is null OR `expires_at >= now()`)), shows expired counts separately, and derives the card status (`operational` / `degraded` / `down`) instead of hard-coding `operational`.

Current local values:

| Tool | Total | Usable | Expired |
|---|---:|---:|---:|
| AutoCAD | 19 | 10 | 8 |
| SketchUp | 16 | 11 | 5 |
| Maxtree | 22 | 11 | 11 |

Verified through the API and the rendered admin card, with no console errors. Laravel suite re-run: 351/351 passed. Production build re-run successfully.
