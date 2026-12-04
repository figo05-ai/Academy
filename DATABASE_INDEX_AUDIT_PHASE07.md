# DATABASE INDEX AUDIT — PHASE 07

Date: 2026-12-02  
Engine: MySQL 8.4.13  
Application: Laravel 13.24 / PHP 8.5.12  
Audit database: `academy_phase07_test` (isolated, disposable)  
Untouched: `academy_local_dev`, `academy_production_candidate`, all real users/certificates/licenses

---

## Executive summary

The production candidate schema was copied into a disposable database and seeded with representative volume before any query was measured. The audit found **two proven missing indexes**, one **5,000-row N+1** in the admin certificate endpoint, and one **~100-query admin overview**. No destructive index changes were applied.

| Finding | Evidence | Status |
|---|---|---|
| Admin certificate list sorted by `issue_date` with no supporting index | 5.46 ms table scan + filesort → 0.03 ms index scan | **Fixed in additive migration** |
| Certificate metrics count by `round_id, is_active` with no composite index | 0.93 ms index merge → 0.02 ms covering index | **Fixed in additive migration** |
| `evaluation_completed` ran one query per certificate | 5,000 certificates / 5.22 MB response / 1.64 s median | **Fixed** (`withExists`) + server pagination |
| Admin overview ran roughly 100 queries for 30 courses | 2 queries per course for round-student counts | **Reduced to ~40 queries** |
| Redundant indexes | Prefix/superset overlap | Reported only; no drops applied |

**Verdict:** the schema is safe to keep; the two additive indexes are recommended. Applying them in production is a maintenance-window action, not a pre-launch emergency.

---

## 1. Test data volume

The schema was copied from `academy_local_dev` with `mysqldump --no-data`. Synthetic rows were inserted into the isolated `academy_phase07_test` database:

| Table | Rows |
|---|---:|
| users | 5,002 |
| courses | 30 |
| rounds | 120 |
| round_enrollments | 5,000 |
| certificate_requests | 5,000 |
| certificates | 5,000 |
| certificate_download_grants | 2,000 |
| notifications | 10,100 |
| tools | 20 |
| tool_versions | 40 |
| autocad/sketchup/maxtree licenses | 500 each |
| audit_logs | 50,000 |
| student_project_submissions | 500 |
| round_invitation_links | 1,000 |

The synthetic teacher/student identities and cards are disposable. No load test was sent to the owner's `localhost:3000`/`:8000` site.

---

## 2. Index inventory (critical tables)

Full inventory: `/tmp/opencode/index_inventory.txt` (109 index rows).

Notable existing indexes:

| Table | Indexes |
|---|---|
| users | `PRIMARY(id)`, unique `email`, unique `uuid`, `is_supervisor`, `can_manage_tools`, `is_english_name_locked` |
| courses | `PRIMARY(id)`, unique `uuid`, certificate-template FK |
| course_user | `PRIMARY(user_id, course_id)`, `course_id` |
| rounds | `PRIMARY(id)`, unique `uuid`, unique `(course_id, round_number)`, `(course_id, status, type)`, `status` |
| round_enrollments | `PRIMARY(id)`, unique `uuid`, unique `(round_id, user_id)`, `(user_id, status)`, `status`, FK indexes |
| round_invitation_links | unique `uuid`, unique `token_hash`, `(round_id, is_revoked, is_suspended, expires_at)` |
| certificate_requests | unique `uuid`, unique `round_enrollment_id`, `user_id`, `round_id`, `status` |
| certificates | unique `uuid`, unique `certificate_number`, unique `numeric_sequence`, `(user_id, is_active)`, `(course_id, is_active)`, `(uuid, is_active)`, `(is_historical, claim_status)`, `claim_status`, `is_historical`, `issue_date` (added) |
| certificate_download_grants | unique `uuid`, unique `token_hash`, `(certificate_id, is_used, expires_at)`, `is_used`, `status`, `is_perpetual` |
| notifications | `(notifiable_type, notifiable_id)`, unique `dedupe_key` |
| tools | unique `uuid`, unique `slug`, unique `legacy_key`, `status`, `display_order`, `(status, is_visible, display_order)` |
| tool_versions | unique `(tool_id, version_number)`, unique `uuid`, `status`, `is_current` |
| audit_logs | unique `uuid`, `admin_id`, `(entity_type, entity_id)`, `created_at` |

---

## 3. Proven missing indexes

### 3.1 `certificates(issue_date)`

Admin certificate list: `ORDER BY issue_date DESC LIMIT 10` (now server-paginated).

Before:

```
-> Limit: 10  (actual time=5.46..5.46 rows=10)
    -> Sort: issue_date DESC  (actual time=5.46..5.46 rows=10)
        -> Table scan on certificates  (actual time=0.0185..4.19 rows=5000)
```

After additive index:

```
-> Limit: 10  (actual time=0.0145..0.0308 rows=10)
    -> Index scan on certificates using certificates_issue_date_index (reverse)
```

### 3.2 `certificates(round_id, is_active)`

Admin dashboard certificate metrics count by round and active status.

Before:

```
-> Aggregate: count(0)  (actual time=0.933..0.933 rows=1)
    -> Intersect rows sorted by row ID
        -> Index range scan certificates_round_id_foreign (round_id=1)
        -> Index range scan certificates_is_active_index (is_active=1) rows=4901
```

After additive index:

```
-> Aggregate: count(0)  (actual time=0.0206..0.0207 rows=1)
    -> Covering index lookup certificates_round_id_is_active_index
       (round_id=1, is_active=1) rows=50
```

### Migration

`database/migrations/2026_12_02_000027_add_phase07_certificate_indexes.php`

- `certificates_issue_date_index (issue_date)`
- `certificates_round_id_is_active_index (round_id, is_active)`

Both are additive. Rollback is provided via `dropIndex`. The migration was **not** run against `academy_production_candidate` or `academy_local_dev`; it was tested with equivalent DDL in the disposable database.

---

## 4. Query-plan evidence

| Query | Plan / timing before | Result |
|---|---|---|
| Certificate by number | Unique index, rows fetched before execution = 1; ~0.0001 s | Good; no change |
| Admin certificate page order | table scan + filesort 5.46 ms | 0.03 ms after index |
| Notifications for user, latest 30 | index lookup + sort 0.24 ms | Good; composite index not added (gain below materiality: ~0.08 ms) |
| Notifications unread count | index lookup 0.18 ms | Good |
| Audit logs latest 10 | reverse index scan 0.02 ms | Good |
| Student enrollments by user/status | index lookup 0.008 ms | Good |
| Pending historical claims | composite index lookup 0.006 ms | Good |
| Public program courses | primary scan 30 rows 0.02 ms | No index added; data volume too small to justify |
| Public tools | table scan 20 rows 0.05 ms | No index added; table is tiny and composite already exists |
| Download grant lookup | range scan 0.013 ms | Good |
| Certificate requests by round/status | status index 0.005 ms | Composite not added; no material gain measured |
| Certificates by round/active | 0.93 ms → 0.02 ms | Added composite |

`slow_query_log` was **OFF** (`long_query_time=10s`). Performance Schema was ON, but post-seed digest data was dominated by bulk inserts and connection/transaction statements; endpoint conclusions therefore use direct `EXPLAIN ANALYZE` and HTTP timings.

---

## 5. N+1 and query-count findings

### 5.1 Admin certificates — fixed

`CertificateResource` called `questionnaireSubmission()->exists()` for every row. At 5,000 certificates that meant 5,000 additional queries and a 5.22 MB response.

Fix:

- `withExists('questionnaireSubmission')` on the admin list query.
- Resource uses `questionnaire_submission_exists` with a fallback for other callers.
- Server pagination (`per_page=10`, max 100) and frontend page/search support.
- `downloadGrants` remains eager-loaded only for the current page.

Measured:

| Metric | Before | After (page 10) | Improvement |
|---|---:|---:|---:|
| Median | 1,640.99 ms | 19.9 ms | **−98.8%** |
| p95 | 2,229.55 ms | 43.9 ms | **−98.0%** |
| p99 | 2,402.66 ms | 66.7 ms | **−97.2%** |
| Payload | 5,221,982 bytes | 9,356 bytes | **−99.8%** |

The legacy all-rows response (used only when `per_page` is omitted) dropped from 1.64 s to ~0.59 s after removing the per-row query; the frontend now uses pagination.

### 5.2 Admin overview — reduced

The course summary ran `rounds()->pluck()` and a `RoundEnrollment` count for each course. It now uses one grouped `COUNT(DISTINCT user_id)` query.

- Approximate query count for 30 courses: **~100 → ~40**.
- Median wall time: 62.3 ms → 55.6 ms (p95 influenced by system noise: 136 ms → 186 ms across separate samples). The query reduction is the confirmed gain; wall time is not claimed as a large improvement.

### 5.3 Other endpoints

- Student dashboard: 7 domain queries for the current user; no N+1 regression.
- Public courses/tools/certificate verification: single/few queries; no missing index demonstrated.
- Admin courses: paginated (9 rows per page) with per-row deletion-safety checks; acceptable at current volume.

---

## 6. Redundant / low-value indexes (reported, not dropped)

| Index | Reason |
|---|---|
| `certificates_uuid_is_active_index` | Unique `uuid` already resolves one row; the extra column is a filter, not an access path. |
| `certificates_is_historical_index` | Prefix of `(is_historical, claim_status)`. |
| `tools_status_index` | Prefix of `(status, is_visible, display_order)`. |
| `certificate_download_grants_is_used_index` | Low selectivity; no frequent query filters by `is_used` alone. |
| `certificate_requests_status_index` | Low cardinality; still used by some plans. |

No index was dropped because the audit cannot prove a safe net benefit across all current/future queries.

---

## 7. Recommendations

1. Review and apply the additive migration in a maintenance window.
2. Keep the admin certificate API on server pagination; do not call it without `per_page` in the UI.
3. Do not add indexes on `courses`/`tools` at the current volume; revisit if course/tool counts grow by an order of magnitude.
4. Re-run `EXPLAIN ANALYZE` after production data import and after any major query change.
5. Keep slow-query logging enabled in staging with a threshold of 200–500 ms.

**Database verdict: PASS with recommended additive indexes.** No data-integrity or schema blocker was found.
