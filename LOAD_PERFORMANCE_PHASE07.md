# LOAD & PERFORMANCE AUDIT — PHASE 07

Date: 2026-12-02  
Audit environment: isolated `academy_phase07_test` database, Laravel `127.0.0.1:8020`, production Next.js build `localhost:3010`  
Application: Laravel 13.24.0 / PHP 8.5.12 / MySQL 8.4.13 / Next.js 16.4.6  
Tooling: k6 v2.4.0 (official binary), Playwright, `EXPLAIN ANALYZE`, `perf`-style process sampling  
Production/owner data: **not touched, not load-tested, not migrated**

---

## Executive summary

| Gate | Result |
|---|---|
| API latency (public reads) | **PASS** — 13–18 ms median |
| Admin certificate page (the Phase 06 blocker) | **PASS** — 1,641 ms → **19.9 ms** median, 5.22 MB → **9.4 KB** |
| Sustained mixed traffic | **PASS** — 50 VUs: **211–230 RPS**, 0 errors, p95 **326–377 ms** |
| Correctness under concurrency | **PASS** — capacity, duplicate issuance, invitation quota, one-time download |
| Recovery after load | **PASS** — 1 VU median 64 ms / p95 175 ms immediately after 50 VU |
| Database capacity | **PASS** — max 12 concurrent connections, no pool exhaustion |
| Production web server | **Conditional** — Laravel ran on PHP's built-in server with 8 workers, not php-fpm |

**Verdict: GO for launch from a performance standpoint**, with the proposed indexes applied and the production runtime (php-fpm + opcache) confirmed. No request failed in any stage, including 50 VUs.

---

## 1. Environment and caveats

- Host: 16 logical CPUs, 16 GB-class desktop, MySQL 8.4.13 local.
- Laravel: `php artisan serve` with `PHP_CLI_SERVER_WORKERS=8`. This is a **development server**, not php-fpm. Results are therefore a conservative lower bound; php-fpm with opcache should be equal or faster per request, but the worker model differs, so production capacity must be re-measured after deployment.
- Next.js: production build (`next start`, 46 static routes prerendered), not `next dev`.
- k6 drove the Next.js BFF, which proxies to Laravel — every measured request includes the Node hop. Direct API timings were measured separately.
- Synthetic data: 5,002 users, 30 courses, 120 rounds, 5,000 enrollments, 5,000 certificates, 10,100 notifications, 50,000 audit logs.
- No load was sent to the owner's live site.

---

## 2. Endpoint latency (direct API, 100 samples unless noted)

Measured with a single sequential client, so these are service times rather than capacity figures.

| Endpoint | Median | p95 | Payload |
|---|---:|---:|---:|
| `GET /api/v1/courses` | 13.2 ms | 19.0 ms | 8.8 KB |
| `GET /api/v1/courses/public` (training catalog) | 14.3 ms | 15.9 ms | 9.1 KB |
| `GET /api/v1/tools` | 15.8 ms | 23.7 ms | 14.9 KB |
| Certificate verification by UUID | 25.2 ms | 49.1 ms | 429 B |
| Certificate verification by number | 25.1 ms | 74.7 ms | 422 B |
| `GET /api/v1/student/dashboard` | 14.8 ms | 27.0 ms | 1.1 KB |
| `GET /api/v1/student/certificates` | 15.4 ms | 28.0 ms | 1.0 KB |
| `GET /api/v1/notifications` | 14.4 ms | 26.8 ms | 5.2 KB |
| `GET /api/v1/admin/academy/overview` | 62.3 ms | 135.9 ms | 14.8 KB |
| `GET /api/v1/admin/courses` (page 9) | 46.5 ms | 103.0 ms | 22.8 KB |
| `GET /api/v1/admin/certificates` (all rows, legacy) | **1,641.0 ms** | **2,229.6 ms** | **5.22 MB** |
| `GET /api/v1/admin/certificates?per_page=10` (fixed) | **19.9 ms** | **43.9 ms** | **9.4 KB** |

BFF equivalents add ~3–5 ms to public reads (e.g. courses 17.1 ms median, student dashboard 18.7 ms), confirming the Node proxy is not a bottleneck.

---

## 3. Fixes validated in this audit

### 3.1 Admin certificates — 98.8% latency reduction

Cause: every certificate row triggered an `evaluation_completed` existence query, and the endpoint returned all 5,000 rows by default.

Changes:
- `withExists('questionnaireSubmission')` in the admin list query.
- `CertificateResource` reads the precomputed flag.
- Server pagination `per_page` (default 10, max 100).
- Admin frontend requests 10-row pages and supports search/page navigation.

Verified in the browser against the isolated production build: page 1 = 10 rows, page 2 = 10 rows, search = 10 rows, summary = 5,000 issued certificates, **zero console errors**.

| Metric | Before | After | Change |
|---|---:|---:|---:|
| Median | 1,641 ms | 19.9 ms | **−98.8%** |
| p95 | 2,230 ms | 43.9 ms | **−98.0%** |
| p99 | 2,403 ms | 66.7 ms | **−97.2%** |
| Response size | 5,221,982 B | 9,356 B | **−99.8%** |

The legacy no-`per_page` call still returns all rows, now ~0.59 s after removing the N+1. The UI no longer uses it.

### 3.2 Admin overview — query count reduced

The course summary ran `rounds()->pluck()` plus a `RoundEnrollment` count per course (2 queries × 30 courses). It now runs one grouped `COUNT(DISTINCT user_id)` query.

- Query count: approximately **100 → 40**.
- Median: 62.3 ms → 55.6 ms; p95 varies with machine noise (136 ms vs 186 ms across samples). The query reduction is confirmed; no large wall-clock claim is made.

### 3.3 `evaluation_completed` resource

Other certificate consumers keep a fallback when the precomputed attribute is absent, so no behavior change outside the admin list.

---

## 4. Load test results (Next.js production BFF)

Workload: 9 mixed endpoints (public courses/catalog/tools, student dashboard/certificates/notifications, admin overview/courses/certificates), 0.1 s think time, authenticated via session cookie for protected routes.

| Stage | VUs | Throughput | Median | p95 | p99 | Failed |
|---|---:|---:|---:|---:|---:|---:|
| Smoke | 1 | 5.7 RPS | 64 ms | 156 ms | 277 ms | 0% |
| Baseline | 5 | 31.3 RPS | 46 ms | 151 ms | 229 ms | 0% |
| Load | 10 | 60.9 RPS | 66 ms | 163 ms | 262 ms | 0% |
| Load | 25 | 162.8 RPS | 33 ms | 147 ms | 231 ms | 0% |
| Load | 50 | 222.6 RPS | 78 ms | 334 ms | 430 ms | 0% |
| Load (repeat) | 50 | 229.6 RPS | 66 ms | 326 ms | — | 0% |
| Load (repeat 2) | 50 | 211.7 RPS | 78 ms | 377 ms | 452 ms | 0% |
| Recovery (immediately after 50 VU) | 1 | 5.6 RPS | 64 ms | 175 ms | 200 ms | 0% |

- `checks_succeeded` = 100% in every stage; `http_req_failed` = 0%; no 5xx, no timeouts, no aborted iterations.
- p95 threshold in the script was 3,000 ms; actual worst p95 was 377 ms — **8× inside the gate**.
- Throughput scales near-linearly to 25 VUs, then flattens around 210–230 RPS at 50 VUs, consistent with the 8-worker PHP dev server becoming the limiter.

---

## 5. Resource behaviour

Sampled every second during the 50 VU run:

| Resource | Observation |
|---|---|
| Host CPU | 50.7% user average across 16 CPUs during the 50 VU window; peak ~56% |
| PHP workers | ~14–16% aggregate CPU (ps), RSS flat at **~474 MB** across the entire run |
| Next.js | ~9–10.8% CPU, RSS grew **780 MB → 843 MB** during ramp-up and stayed flat |
| MySQL | 3–12 connected threads, 2–8 running; never approached `max_connections` |
| Errors in Laravel log | none (`~ 4–7 ms` per proxied request in the tail) |

No memory growth pattern indicative of a leak; no connection-pool exhaustion; no I/O saturation (iowait ≤ 7.6% early, ≤ 0.8% at peak).

---

## 6. Concurrency / correctness tests

These are the tests that separate “fast” from “safe to launch”.

| Test | Setup | Result |
|---|---|---|
| Round capacity | capacity 5, 20 concurrent enrollments | **5 success, 15 rejected, exactly 5 active** |
| Duplicate certificate issuance | 12 concurrent approvals for one enrollment | **1 certificate, 1 distinct number** |
| Invitation quota | quota 5, 20 concurrent enrollments | **5 success, 15 rejected, `used_count=5`, 5 active** |
| One-time download grant | 10 concurrent downloads on a single-use grant | **1 × 200, 9 × 403, `download_count=1`** |

The download test initially exposed a **double increment** (`download_count=2`). Fixed in `CertificateDownloadService` / `CertificateDownloadGrant::markCompleted()` so the counter is incremented exactly once whether the grant is consumed through streaming or a direct/legacy completion. Re-verified: one success, nine denials, count = 1.

---

## 7. Database support

- `EXPLAIN ANALYZE` for the admin certificate sort changed from table scan + filesort (**5.46 ms**) to reverse index scan (**0.03 ms**).
- Round/active certificate count changed from index merge (**0.93 ms**) to covering index lookup (**0.02 ms**).
- Full details in `DATABASE_INDEX_AUDIT_PHASE07.md`.

---

## 8. Capacity interpretation

At the measured mix:

- 5,000 certificates and 30 courses are handled comfortably.
- 50 concurrent users ≈ 210–230 RPS on this hardware through the BFF.
- The observed limiter is PHP worker CPU, not MySQL and not Node.
- Extrapolation beyond 50 VUs is **not** claimed. If launch traffic can exceed ~200 concurrent users, run the same k6 script against the production php-fpm pool before opening registration.

Recommended production checks before launch:

1. Confirm php-fpm `pm.max_children` sized to available RAM (each worker ≈ 60–80 MB observed here).
2. Confirm opcache enabled and `APP_DEBUG=false`.
3. Apply the two additive certificate indexes.
4. Re-run the 10/25/50 VU stages against staging for one baseline.

**Performance verdict: PASS.** The Phase 06 admin-certificate bottleneck is resolved and measured, concurrency invariants hold, and no error or exhaustion was observed at 50 VUs.
