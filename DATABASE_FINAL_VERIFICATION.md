# DATABASE FINAL VERIFICATION — PHASE 09

Date: 2026-12-02  
Server: MySQL 8.4.13-0ubuntu0.26.04.2  
Client: mysqldump 8.4.13, gzip 1.14  
Scope: read-only verification of existing databases, followed by a full production backup and isolated restore test  
Not performed: any write/update/delete on existing databases, production restore, deployment, DNS change, Git operation

---

## 1. Selected release database

**Selected database: `academy_local_dev`**

### Comparison against `academy_production_candidate`

| Object | `academy_local_dev` | `academy_production_candidate` | Result |
|---|---:|---:|---|
| Users | 150 | 150 | Identical rows |
| Certificates | 169 | 169 | Identical rows |
| Historical certificates | 169 | 169 | Identical |
| Licenses (AutoCAD/SketchUp/Maxtree) | 19 / 16 / 22 = 57 | 19 / 16 / 22 = 57 | Identical rows |
| Tools / versions | 3 / 3 | 3 / 3 | Identical |
| Courses | **12** | **1** | Local has 11 additional published courses |
| Course topics | **52** | table absent | Local has migration `000026` |
| Course instructors | **14** | 0 | Local has legitimate links |
| Legacy course sessions | **7** | 0 | Local has the original Photoshop sessions |
| Admin audit log | **77** | 0 | Local records the admin course work |
| Migrations | **46** | 45 | Local is newer |
| Tables | 57 | 56 | Local includes `course_topics` |

Row-level comparison results:

- Users not present in the other database: **0 in both directions**.
- Certificates not present in the other database: **0 in both directions**.
- Licenses not present in the other database: **0 in both directions**.
- Tools not present in the other database: **0 in both directions**.
- Courses: **11 local-only, 0 candidate-only**.
- Value mismatches across shared users, certificates and all three license tables: **0**.

The 11 extra courses are real Arabic-named academy programmes, all published, with 52 topics, 14 instructor links, course images, and audit entries created/updated by admin user 1 on 2026-12-02. They are the approved content work completed after the candidate clone, not E2E fixtures.

**Conclusion:** `academy_local_dev` is the latest approved business dataset and a strict superset of `academy_production_candidate` for all core business records. The candidate is a stale snapshot and was **not** selected. The active status of the local database was not, by itself, the reason for selection.

`academy_e2e_test` was inspected but **excluded**: 155 users, 4 certificates, 3 certificate requests, 2 enrollments and test fixtures. It was never exported.

---

## 2. Record counts per table

Counts below were verified in the restored database (the backup snapshot).

| Table | Rows |
|---|---:|
| `admin_course_assignments` | 0 |
| `audit_logs` | 77 |
| `autocad_device_requests` | 67 |
| `autocad_licenses` | 19 |
| `cache` | 4 |
| `cache_locks` | 0 |
| `certificate_download_grants` | 0 |
| `certificate_requests` | 0 |
| `certificate_sequences` | 1 |
| `certificate_templates` | 0 |
| `certificates` | 169 |
| `consent_outbox` | 0 |
| `course_instructor` | 14 |
| `course_sessions` | 7 |
| `course_topics` | 52 |
| `course_user` | 2 |
| `courses` | 12 |
| `failed_jobs` | 0 |
| `instructors` | 4 |
| `job_batches` | 0 |
| `jobs` | 0 |
| `legacy_course_evaluations` | 0 |
| `legacy_user_mapping` | 150 |
| `maxtree_licenses` | 22 |
| `migrations` | 46 |
| `notifications` | 0 |
| `password_reset_tokens` | 0 |
| `personal_access_tokens` | 4 |
| `project_review_logs` | 0 |
| `project_submission_files` | 0 |
| `project_submission_revisions` | 0 |
| `projects` | 10 |
| `questionnaire_answers` | 0 |
| `questionnaire_questions` | 0 |
| `questionnaire_submissions` | 0 |
| `round_enrollments` | 0 |
| `round_invitation_links` | 0 |
| `round_project_requirements` | 0 |
| `rounds` | 0 |
| `session_user` | 1 |
| `sessions` | 246 |
| `settings` | 1 |
| `sketchup_device_requests` | 138 |
| `sketchup_licenses` | 16 |
| `student_project_submissions` | 0 |
| `tool_activation_configs` | 3 |
| `tool_activation_events` | 0 |
| `tool_content_sections` | 0 |
| `tool_download_events` | 0 |
| `tool_faqs` | 0 |
| `tool_features` | 13 |
| `tool_installation_steps` | 12 |
| `tool_media` | 0 |
| `tool_specifications` | 16 |
| `tool_versions` | 3 |
| `tools` | 3 |
| `users` | 150 |
| **Total** | **1,262** |

All tables use **InnoDB**. Every table has a primary key. There are no views, triggers, routines, or events.

---

## 3. Users

| Check | Result |
|---|---|
| Total | 150 |
| Password hash format | 150 bcrypt (`$2y$`), 0 plaintext/empty |
| Admin / Supervisor | 1 user (`admin@academy.com`), both flags set |
| Active / inactive | 47 active, 103 inactive |
| Duplicate emails | 0 |
| Duplicate UUIDs | 0 |
| Null/invalid UUIDs | 0 |
| E2E accounts (`@academy.test`) | 0 |
| Legacy mapping | 150 rows, 0 orphans, 0 duplicate legacy IDs |
| Broken user relationships | 0 |

Password hashes are byte-identical to the approved candidate (aggregate fingerprint matched). Password correctness cannot be re-derived without plaintext; preservation and format are verified.

One legacy account (user id 150) uses an external disposable-domain address and looks like historical spam. It is present in **both** local and candidate, is not an E2E account, and was not deleted.

---

## 4. Academy content

| Check | Result |
|---|---|
| Courses | 12, all published |
| Course topics | 52, all linked to valid courses |
| Instructors | 4, with 14 valid course links |
| Legacy course sessions | 7, all on the original Photoshop course, with Google Drive links |
| Projects / portfolio | 10, all with images |
| Course enrollments (`course_user`) | 2, valid |
| Session completion (`session_user`) | 1, valid |
| Rounds / enrollments / invitations | 0 current records |
| Synthetic/test/staging courses | 0 |
| Orphaned course relationships | 0 |

The 11 newer courses cover the technical-office diploma, irrigation packages, landscape design, AutoCAD, real-time rendering, SketchUp, Lumion, 3ds Max, Corona and D5. They are the approved DB-driven course content.

---

## 5. Certificates

| Check | Result |
|---|---|
| Total | 169 |
| Historical | 169 |
| Active | 169 |
| Claim status | 169 `unclaimed` |
| Distinct certificate numbers | 169 |
| Duplicate numbers | 0 |
| Serial range | `LTO-2026-000101` → `LTO-2026-000269` (contiguous) |
| Distinct numeric sequences | 169 |
| Null numeric sequences | 0 |
| Global sequence | `global = 269` |
| Sequence below max number | No |
| Synthetic test numbers (`LTO-2026-9…` / TEST) | 0 |
| Student names / course snapshots | Present on all 169 |
| Certificate PDF paths | 0 (no generated PDFs yet) |

All 169 certificates are snapshot-only historical imports: `user_id`, `course_id`, `round_id` and `issue_date` are `NULL` by the current approved data model. Names and course titles are stored as snapshots. This is not an orphaned relationship (the columns are nullable), but it means the public verification page has no issue date to display. `issue_date_precision` is `month` on all 169. This is an inherited data limitation, not a backup defect.

---

## 6. Tools and licensing

| Tool | Versions | Specs | Features | Steps | Activation configs | Installer |
|---|---:|---:|---:|---:|---:|---|
| AutoCAD | 1 (`v3.2.1`) | 6 | 5 | 5 | 1 | present |
| SketchUp | 1 (`v0.6.7`) | 4 | 3 | 3 | 1 | present |
| Maxtree | 1 (`v3.3.1`) | 6 | 5 | 4 | 1 | present |

| License table | Total | Active | With expiry | Orphan owners |
|---|---:|---:|---:|---:|
| AutoCAD | 19 | 18 | 9 | 0 |
| SketchUp | 16 | 16 | 5 | 0 |
| Maxtree | 22 | 22 | 11 | 0 |
| **Total** | **57** | **56** | **25** | **0** |

- 57 licenses are held by 22 distinct users; 35 users hold more than one tool license.
- Every `user_id` resolves to a valid user; no duplicate owner within a tool.
- Device requests: AutoCAD 67 (24 consumed), SketchUp 138 (83 consumed). All consumed requests have a user; no pending request has a user; no orphan users.
- One AutoCAD device request (id 67) is unconsumed and expired. It is an operational artifact, not a license.

No fake/demo tools were found. Installers are real files in public storage (see §8).

---

## 7. Structure, migrations, indexes and integrity

### Migrations

- 46 migrations applied.
- **Pending: exactly one** — `2026_12_02_000027_add_phase07_certificate_indexes`.
- Candidate has 45 applied (missing `000026` and `000027`); it is not the release dataset.

### Phase 07 indexes

The two Phase 07 indexes are **absent** in the selected database:

- `certificates_issue_date_index`
- `certificates_round_id_is_active_index`

They were applied and benchmarked in staging but were never applied to the release database. The backup intentionally preserves the current schema; production must run the pending migration separately. No index was created during this phase.

### Schema drift (present in both local and candidate)

1. `legacy_user_mapping` table (150 rows) has no Laravel migration. It is an inherited migration artifact and is included in the backup.
2. `certificates.issue_date` is nullable in the release schema, while a fresh migration creates it `NOT NULL`.
3. `certificates.issue_date_precision` (`enum('day','month')`) exists in the release schema but has no migration.

These are approved-dataset drift, not damage. **Do not run `migrate:fresh`** on this database. The pending index migration is compatible with the nullable column.

### Integrity checks

| Check | Result |
|---|---|
| Tables | 57, all InnoDB |
| Tables without primary key | 0 |
| Foreign-key constraints | 85 |
| Orphaned foreign-key rows | **0** |
| Duplicate user emails | 0 |
| Duplicate user UUIDs | 0 |
| Duplicate certificate numbers | 0 |
| Duplicate certificate UUIDs | 0 |
| Duplicate legacy mapping IDs | 0 |
| Schema objects | 0 views, 0 triggers, 0 routines, 0 events |
| Character set / collation | `utf8mb4` / `utf8mb4_unicode_ci` |

---

## 8. External storage references

The SQL backup does **not** contain uploaded files. Database references found:

| Reference type | Files | Status |
|---|---:|---|
| Course images | 12 | all present locally |
| Project / portfolio images | 10 | all present locally |
| Tool installers | 3 | all present locally |
| Certificate PDFs | 0 | none generated |
| Certificate templates | 0 | none uploaded |
| Project submission files | 0 | none |
| Tool media | 0 | none |

- Total: **25 files, 28,899,675 bytes**.
- All 25 are under `storage/app/public/` and were verified present with SHA-256 hashes.
- Full manifest: `phase09_external_assets.tsv` in the backup directory.
- Course sessions contain external Google Drive links; these are URLs, not files, and require no transfer.
- Contabo S3 was **not** contacted or modified. No certificate PDFs exist, so there was no S3 object to inventory.
- The 25 public assets must be transferred separately and placed under the production `storage/app/public/` tree, followed by `php artisan storage:link`.

---

## 9. Confirmed synthetic / operational data

| Item | Finding | Decision |
|---|---|---|
| E2E database | 155 users, 4 certificates, test fixtures | Excluded entirely |
| E2E accounts / courses / certificates in selected DB | none | Pass |
| `personal_access_tokens` | 4 expired development tokens (`academy-nextjs`, `perf-bench-admin`, `perf-bench-student`) | Included in full backup; revoke/delete after restore |
| `sessions` | 246 restored rows from local logins | Included; clear after restore |
| `cache` | 4 rows | Included; clear after restore |
| AutoCAD device request id 67 | unconsumed and expired, user_id null | Included; remove expired requests after restore if policy allows |
| Legacy spam-looking user id 150 | external disposable domain, exists in both local and candidate | Documented; not deleted |
| Test/phase/staging courses | none | Pass |

These operational rows do not affect the business-data verdict, but they should not remain active in production.

---

## 10. Backup and restore result

| Item | Value |
|---|---|
| Backup file | `academy_v1_production_20261202_220704.sql.gz` |
| Requested path | `/home/figo/Desktop/Felo/Projects/Academy/backups/production-release/` |
| Secure copy | `/home/figo/.local/share/academy-production-release/` (0700/0600) |
| Size | **111,270 bytes** (109 KiB) |
| SHA-256 | `2ea12da2b7ada8f54a1664276c81bbc98541dec2379668eb65751f1d61db0f84` |
| gzip integrity | passed |
| CREATE TABLE statements | 57 |
| INSERT statements | 29 (multi-row) |
| `USE` / `CREATE DATABASE` statements | 0 / 0 |
| Restore database | `academy_v1_restore_verify_20261202_220704` |
| Restore duration | 24.6 s |
| Restored tables | 57 |
| Restored rows | 1,262 |
| Row-count mismatch | only volatile `sessions` (source 247 at count time vs snapshot 246) |
| Business fingerprint match | users, certificates, courses, topics, legacy mapping, all license tables — exact |
| FK orphans after restore | 0 |
| `migrate:status` on restored DB | 46 ran, 1 pending (`000027`) |
| Eloquent smoke test | 150 users, 169 certs, 3 tools, 12 courses, admin/supervisor flags correct |
| Restore database disposition | dropped after verification; no application was pointed at it |

The requested path is on an NTFS/FUSE mount that enforces `0755` and ignores `chmod`. A byte-identical **secure copy** with `0700/0600` is stored on ext4 at the path above. The NTFS copy must be moved to encrypted media before any external handoff. No encrypted archive was created because no approved recipient key is configured.

---

## 11. Release-data verdict

**PASS — with documented caveats.**

The selected `academy_local_dev` database contains the latest legitimate academy data, is a strict superset of the approved candidate for users, certificates and licenses, and has no duplicate, orphaned or synthetic E2E business records. The backup is complete, checksummed, restorable, and compatible with the current Laravel release.

Caveats that must travel with the release:

1. Apply pending migration `000027` after restore; the Phase 07 indexes are not in the backup.
2. Preserve the legacy schema drift (`legacy_user_mapping`, nullable `issue_date`, `issue_date_precision`); never run `migrate:fresh`.
3. All 169 historical certificates are unclaimed and snapshot-only with no issue dates.
4. Clear sessions/cache and revoke the four expired development tokens after restore.
5. Transfer the 25 external public files (28.9 MB) separately; the SQL dump does not include them.
6. Do not use the stale `academy_production_candidate` or the `academy_e2e_test` database as the production dataset.

The original databases were read-only throughout. No row was deleted, updated, or inserted; no schema change was made; no production restore, deployment, or Git operation was performed.
