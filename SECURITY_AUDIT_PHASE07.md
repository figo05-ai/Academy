# SECURITY AUDIT — PHASE 07

Date: 2026-12-02  
Application: Laravel 13.24.0 / PHP 8.5.12 (API `127.0.0.1:8020`) + Next.js 16.4.6 (BFF `127.0.0.1:3010`)  
Database: isolated `academy_phase07_test`  
Method: manual authorization review, OWASP ZAP baseline (Docker), header/CORS/CSRF probes, Playwright access-control checks, Composer/npm audits, OSV-Scanner  
Live data: **not accessed, not scanned, not modified**

---

## Verdict

**CONDITIONAL GO.** No authentication bypass, cross-tenant access, or injection path was found in the application code, and the two confirmed exposure/integrity defects were fixed and re-verified. Launch is conditional on:

1. Patching the vulnerable Composer dependencies (Laravel ≥ 13.40, Symfony 7.4.25, phpseclib ≥ 3.0.58) and re-running the suite.
2. Setting `APP_ENV=production`, `APP_DEBUG=false`, HTTPS-only cookies and `FRONTEND_URL=https://…`.
3. Applying the certificate indexes and re-running ZAP/header checks over TLS.

No **exploitable** critical finding remains in the current configuration; the critical Laravel advisory targets a guard the application does not use.

---

## 1. Findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| S-01 | Medium | `GET /api/v1/courses` returned **unpublished/draft** courses to anonymous callers | **Fixed** |
| S-02 | Medium (functional) | `courseContent` resolved users via `$request->user()` only; Sanctum bearer users were treated as anonymous, so enrolled students got 404 on their own draft course | **Fixed** |
| S-03 | High (integrity) | One-time certificate download grant incremented `download_count` twice | **Fixed** |
| S-04 | Medium | BFF responses lacked clickjacking, nosniff, CSP, Permissions-Policy and HSTS headers | **Fixed** |
| S-05 | Low | PHP version leaked via `X-Powered-By` | **Fixed** |
| S-06 | Critical (dependency) | Laravel 13.24.0 TokenGuard auth-bypass advisory (fixed 13.27.0) | **Not reachable; upgrade required** |
| S-07 | High (dependency) | Symfony 7.4.15 ReDoS / header / YAML / mailer advisories | **Patch required before launch** |
| S-08 | High (dependency) | `league/commonmark` 2.9.0 has 6 advisories (4 high) | **Not used by app code; upgrade/remove** |
| S-09 | Low | `APP_DEBUG=true` in `.env` and `.env.example` | Deployment gate |
| S-10 | Low | API CSP allows `unsafe-inline` / `unsafe-eval` | Residual; nonce roadmap |
| S-11 | Low/Medium (privacy) | Certificate verification by sequential number discloses names; throttled but enumerable | Accepted with mitigation |
| S-12 | Info | COEP not set; some pages intentionally non-storable | Accepted |
| S-13 | Low | Public catalog/tools endpoints have no per-IP throttle | Mitigate at edge |

---

## 2. Confirmed fixes

### S-01 — Draft course disclosure (fixed)

`publicCourses` queried all courses and returned `is_published` content to anyone. Verified with a disposable draft course:

```
before: inPublicList = true
after:  inPublicList = false
```

The public query now filters `is_published = true`. Draft course content (`/courses/{uuid}/content`) remains visible only to admins and enrolled students; anonymous requests receive **404**.

### S-02 — Sanctum user resolution (fixed)

`courseContent` used `$request->user()`, which does not resolve `Authorization: Bearer` tokens for the `sanctum` guard. A real enrolled student therefore received **404** for their draft course. Changed to:

```php
$user = auth('sanctum')->user() ?? $request->user();
```

Verified end-to-end with the seeded student token:

| Caller | Draft course list | Draft content |
|---|---|---|
| Anonymous | not listed | **404** |
| Enrolled student (bearer) | not listed | **200**, `is_enrolled=true`, 10 sessions |
| Admin | listed in admin API | 200 |

This was a functional/authorization-resolution bug, not an anonymous disclosure.

### S-03 — Download grant double count (fixed)

Ten concurrent downloads on a single-use grant produced **1 × 200 / 9 × 403** but `download_count = 2`. The counter was incremented when the grant moved to `streaming` and again in `markCompleted()`. `markCompleted()` now records exactly one completion regardless of path:

```php
if ($this->download_count < 1) {
    $this->download_count = 1;
}
$this->status = 'completed';
$this->is_used = true;
```

Re-verified: one success, nine denials, `download_count = 1`. Certificates, numbering, and license rows were not altered.

### S-04/S-05 — Response hardening (fixed)

Added `SecurityHeadersMiddleware` on web and API groups and `headers()` in `templet/next.config.ts`. Verified by `curl`:

```
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'self'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Permitted-Cross-Domain-Policies: none
```

`X-Powered-By` is removed at the PHP level (`header_remove`) because the SAPI re-adds it after the response bag is built. Production should additionally set `expose_php=Off`.

---

## 3. OWASP ZAP baseline

Two Docker baseline scans against the isolated production BFF (`zap-baseline.py`, spider 1 min, passive rules only):

| Run | FAIL | WARN | PASS |
|---|---:|---:|---:|
| Before header fixes | **0** | **8** | 60 |
| After header fixes | **0** | **4** | 64 |

Warnings resolved after the change: missing anti-clickjacking header, missing `X-Content-Type-Options`, `X-Powered-By` leak, CSP not set, Permissions-Policy not set.

Remaining warnings (reviewed, none exploitable):

| Warning | Assessment |
|---|---|
| Non-Storable Content (10049) | Informational. Auth/dynamic pages intentionally send `no-store`. |
| CSP: Failure to Define Directive with No Fallback (10055) | BFF CSP intentionally scopes `frame-ancestors`/`object-src`/`base-uri`; adding `default-src` without a nonce would break Next.js inline bootstrap. Nonce-based CSP is the follow-up. |
| Modern Web Application (10109) | Informational fingerprinting only. |
| COEP Header Missing (90004) | Deliberate. `require-corp` would break third-party images/CDN assets. |

**Scope gap:** this is a passive baseline; it is not authenticated active scanning and does not replace a manual pentest of uploads, PDF generation, or plugin auth. Those were reviewed in code and covered by 351 feature tests, but not fuzzed.

---

## 4. Access-control and request-forgery probes

| Probe | Result |
|---|---|
| CORS preflight from `https://evil.example` on API | No `Access-Control-Allow-Origin`; only `Vary: Origin` |
| Cross-origin `POST /api/auth/login` on BFF | **403** (origin rejected) |
| Same-origin `POST /api/auth/login` | **422** (validation reached, CSRF accepted) |
| Project asset without auth (not public) | **401** |
| Project asset as non-owner student | **403** |
| Draft course as anonymous | **404** |
| Login throttle | 5/min in production (120/min in local/testing) |
| Password reset / forgot password | 5/min, hashed tokens |
| Certificate verification | 20–30/min in production |
| Plugin device flow | 10/min start, 30/min exchange, 120/min authenticated |
| Download grant concurrency | Single use enforced atomically |

CORS is explicit (`FRONTEND_URL` plus localhost origins), with credentials enabled — no wildcard. Production must set `FRONTEND_URL` to the real HTTPS origin, otherwise credentialed requests from the real site will be rejected (fail-closed, not a leak).

---

## 5. Dependency audit

### Composer (production)

`composer audit --no-dev`: **29 advisories across 9 packages**.
OSV-Scanner 2.7.1 independently confirmed 8 vulnerable Composer packages.

| Package | Installed | Advisories | Patched | Reachability |
|---|---|---|---|---|
| laravel/framework | 13.24.0 | 1 critical, 1 medium, 2 low | 13.27.0 (critical/medium), 13.40.0 (low) | **Critical not reachable** — `config/auth.php` defines only the `web` session guard; APIs use Sanctum. No `token` guard exists. |
| symfony/http-foundation | 7.4.15 | 1 high (ReDoS), 5 others | 7.4.19 / 7.4.23 / 7.4.24 | Header parsing is framework-level; patch before launch. |
| symfony/yaml | 7.4.15 | 1 high (parser DoS), 1 other | 7.4.18 / 7.4.23 | YAML is config-time, not user-supplied. |
| symfony/http-kernel | 7.4.15 | 2 | 7.4.24 | Framework request handling. |
| symfony/routing | 7.4.15 | 3 | 7.4.24 | URL generation. |
| symfony/mailer | 7.4.15 | 2 | 7.4.24 | Mail flows. |
| symfony/mime | 7.4.15 | 1 medium | 7.4.22 | Mail header injection. |
| phpseclib/phpseclib | 3.0.56 | 1 medium, 1 unrated | 3.0.57 / 3.0.58 | Key parsing; not on the public web path. |
| league/commonmark | 2.9.0 | 4 high, 1 medium | 2.10.1+ | **No usage found in `app/`, `config/`, or `composer.json` direct requires** — transitive only. |
| league/flysystem | 3.35.2 | 1 low | 3.35.3+ | Path normalizer; storage paths are not user-controlled here. |

Targeted remediation (patch-level within the current majors — no Symfony 8 jump):

```bash
composer require "laravel/framework:^13.40" --with-all-dependencies
composer update "symfony/*:^7.4.25" "phpseclib/phpseclib:^3.0.58" --with-dependencies
php artisan test
```

The earlier “broad upgrade” concern came from an unconstrained `composer update` that proposed Symfony 8. A version-constrained update stays on 7.4.x and 13.x. It was **not applied during this audit**, so it remains a launch condition.

### npm

| Scope | Result |
|---|---|
| `npm audit --omit=dev` (production bundle) | **0 vulnerabilities** |
| Full `npm audit` (includes dev tooling) | 8 advisories: 1 critical (`cross-spawn` 7.0.6), 7 moderate (`typescript-eslint` chain, `minimatch`) |
| OSV-Scanner on `package-lock.json` | 2 packages (`cross-spawn`, `minimatch`) |

The critical and moderate findings are **development-only** (ESLint/TypeScript tooling) and are not shipped. They should still be updated in the next tooling pass; they do not block production.

---

## 6. Configuration gates for production

| Setting | Required | Current repo state |
|---|---|---|
| `APP_ENV` | `production` | `local` |
| `APP_DEBUG` | **`false`** | **`true`** in `.env` and `.env.example` |
| `APP_URL` / `FRONTEND_URL` | HTTPS production origins | `http://localhost` |
| `SESSION_SECURE_COOKIE` | `true` | not set |
| `SESSION_SAME_SITE` | `lax` or `strict` | not set |
| `SANCTUM_STATEFUL_DOMAINS` | real domain only | localhost list |
| `expose_php` | `Off` | server-dependent |
| TLS | enforced (HSTS already emitted) | audit ran over HTTP |
| Queue worker | running for PDFs/mail | verify at deploy |

`APP_DEBUG=true` in a deployed environment would expose stack traces, env values, and SQL. This is the single highest-impact deployment mistake available; it must be asserted by the deploy pipeline (e.g. fail the release if `APP_DEBUG` is not `false`).

---

## 7. Accepted residual risks

1. **Public certificate registry.** Verification by printed number exposes student name, course, round and issue date. Numbers are sequential, so with the production limit of 20–30 requests/min per IP a determined actor could enumerate the registry over hours. This is inherent to a public verification service; recommend requiring the issue year plus number, or adding a CAPTCHA/edge challenge if privacy policy requires it.
2. **Permissive CSP on the API.** `script-src` includes `unsafe-inline`/`unsafe-eval` for the legacy inline bootstrap. No reflected/stored XSS was found; tighten with nonces when the frontend is migrated.
3. **No per-IP throttle on public catalog/tools.** Capacity tests show the app survives 50 VUs, but scraping/abuse should be rate-limited at Cloudflare.
4. **Passive-only DAST.** Authenticated active scanning and file-upload fuzzing were not performed.

---

## 8. Regression evidence

- PHPUnit: **351/351 passing**, 1,842 assertions (after all fixes).
- `tsc --noEmit`: clean.
- Production build: compiled successfully, 46 static routes.
- Playwright public suite against the local site: **6/6 passed**.
- Admin certificate page against the isolated build: pagination 10 rows/page, search works, 0 console errors.
- Concurrency: capacity 5/5 with 15 rejected; duplicate issuance yields one certificate; invitation quota 5/5 with 15 rejected; one-time download 1 success / 9 denied.

**Security verdict: CONDITIONAL GO.** Application-level access control is sound after the fixes; dependency patching and production configuration are the remaining gates, both fully specified above.
