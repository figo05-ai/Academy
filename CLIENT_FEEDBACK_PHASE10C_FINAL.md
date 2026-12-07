# CLIENT FEEDBACK — PHASE 10C FINAL

Date: 2026-12-06  
Scope: local project only  
Official spelling applied: **اللآندسكيب**  
Not performed: production deployment, production database write, Git commit/push/PR, seeders, database reset

---

## 1. Result

The Arabic term was corrected across the user-visible application and the local dynamic content.

- Code/UI occurrences replaced: **230** in **62 files**
- Local database field values updated: **23** across **5 tables**
- English `Landscape` terms unchanged
- URLs, routes, slugs, API endpoints, variables, CSS classes and database column names unchanged
- Historical certificates, users, licenses and audit logs untouched

The old spelling is no longer present in the website UI or in the local dynamic content reviewed below.

---

## 2. Replacement rules used

The following Arabic forms were converted:

| Old | New |
|---|---|
| `اللاندسكيب` | `اللآندسكيب` |
| `للاندسكيب` | `للآندسكيب` |
| `واللاندسكيب` | `واللآندسكيب` |
| `لاندسكيب` (indefinite) | `لآندسكيب` |
| `لاندسكيبنج` | `لآندسكيبنج` |

The English word `Landscape` was not changed. Route names such as `/training/landscape` were not changed.

---

## 3. Files affected

### Summary by area

| Area | Files |
|---|---:|
| `templet/src` UI, components, data, CSS | 55 |
| `app/` Laravel API messages and import defaults | 3 |
| `tests/` expected Arabic strings | 2 |
| `e2e/` Playwright expected text | 1 |
| `database/migrations` instructor seed titles | 1 |
| **Total** | **62** |

### Full file list

<details>
<summary>62 modified files</summary>

```text
templet/src/app/globals.css
templet/src/app/layout.tsx
templet/src/app/about/page.tsx
templet/src/app/admin/academy/page.tsx
templet/src/app/admin/academy/courses/page.tsx
templet/src/app/admin/academy/courses/[courseUuid]/rounds/create/page.tsx
templet/src/app/autocad/authorize/page.tsx
templet/src/app/certificates/verify/page.tsx
templet/src/app/certificates/verify/[uuid]/page.tsx
templet/src/app/course-list/page.tsx
templet/src/app/gallery/page.tsx
templet/src/app/instructors/[slug]/page.tsx
templet/src/app/invitation/[token]/page.tsx
templet/src/app/portfolio/page.tsx
templet/src/app/signin/page.tsx
templet/src/app/sketchup/authorize/page.tsx
templet/src/app/tools/page.tsx
templet/src/app/tools/[slug]/page.tsx
templet/src/app/training/page.tsx
templet/src/app/training/irrigation/page.tsx
templet/src/app/training/landscape/page.tsx
templet/src/app/training/technical-office/page.tsx
templet/src/app/user/certificates/page.tsx
templet/src/app/user/dashboard/page.tsx
templet/src/app/volunteer/page.tsx
templet/src/components/BestSellingSection.tsx
templet/src/components/CategoriesSection.tsx
templet/src/components/Footer.tsx
templet/src/components/Header.tsx
templet/src/components/HeroSection.tsx
templet/src/components/NewsletterSection.tsx
templet/src/components/TopInstructorsSection.tsx
templet/src/components/about/AboutVision.tsx
templet/src/components/about/AboutWhoWeAre.tsx
templet/src/components/about/WhyChooseUsSection.tsx
templet/src/components/admin/CourseClassificationFields.tsx
templet/src/components/admin/CourseTopicsFields.tsx
templet/src/components/instructors/InstructorProfileHero.tsx
templet/src/components/portfolio/PortfolioClient.tsx
templet/src/components/tools/ToolDetailHero.tsx
templet/src/components/training/IrrigationSection.tsx
templet/src/components/training/LandscapeCourses.tsx
templet/src/components/training/PathwayNav.tsx
templet/src/components/training/TechnicalOfficeSection.tsx
templet/src/components/training/TraineeWorkSection.tsx
templet/src/components/training/TrainingCta.tsx
templet/src/data/about.ts
templet/src/data/categories.tsx
templet/src/data/featuredCourses.ts
templet/src/data/footer.ts
templet/src/data/instructors.ts
templet/src/data/navigation.ts
templet/src/data/tools.ts
templet/src/data/training.ts
templet/src/data/whyChooseUs.ts
app/Http/Controllers/Api/V1/AcademyApiController.php
app/Http/Controllers/Api/V1/Admin/CourseController.php
app/Services/Tools/LegacyToolImporter.php
tests/Feature/Phase04BUserManagementTest.php
tests/Feature/V1DatabaseFoundationTest.php
e2e/student/student.spec.ts
database/migrations/2026_12_01_000001_add_catalog_placement_and_instructors_to_courses.php
```

</details>

---

## 4. Local dynamic database content

The local `academy_local_dev` database was reviewed and the following user-visible fields were updated:

| Table | Field | Values updated |
|---|---|---:|
| `courses` | `title` | 6 |
| `courses` | `description` | 2 |
| `course_topics` | `title` | 3 |
| `course_topics` | `description` | 2 |
| `instructors` | `title` | 3 |
| `tools` | `short_description_ar` | 1 |
| `tools` | `description_ar` | 3 |
| `tool_features` | `title_ar` | 3 |
| **Total** | | **23** |

Examples after update:

- `أوتوكاد ثنائي الأبعاد للآندسكيب`
- `سكتش آب للآندسكيب`
- `ثري دي ماكس للآندسكيب`
- `ريل تايم لآندسكيبنج`

### Protected data

The following were intentionally not modified:

- historical `certificates.course_title` snapshots,
- users, roles, permissions,
- certificates, serial numbers, certificate sequences,
- licenses and activation/device records,
- audit logs and historical JSON snapshots.

`certificates.course_title` contained no old-spelling values requiring correction; its existing `كامب اللآندسكيب` wording is already in the approved form.

---

## 5. Tests and verification

### Static checks

| Check | Result |
|---|---|
| Old `اللاندسكيب` in UI/app/tests after replacement | **0** |
| New `اللآندسكيب` occurrences in UI/app/tests | **230** |
| Replacement/mojibake characters | **0** |
| TypeScript `tsc --noEmit` | Passed |
| Next.js production build | Passed |

### Browser checks

Checked at Desktop 1440×900 and Mobile 390×844:

- Home
- `/training`
- `/training/landscape`
- `/training/irrigation`
- `/training/technical-office`
- `/volunteer`
- `/portfolio`
- `/about`
- `/contact`

Results:

| Check | Result |
|---|---|
| All pages return 200 | Pass |
| Old spelling visible on page | **0 occurrences** |
| New spelling visible | Present on every relevant page |
| Horizontal overflow | **0** on all tested pages |
| Console errors | **0** |
| RTL layout | Preserved |
| Arabic text rendering | Correct — no broken characters |

Screenshots:

- `screenShot/phase10c-after/` — desktop and mobile captures for all nine pages.

### Regression suite

| Gate | Result |
|---|---|
| PHPUnit | **352 / 352 passed**, 1,874 assertions |
| Playwright public site health | **6 / 6 passed** |
| TypeScript | Passed |
| Next production build | Passed |

---

## 6. Remaining positions needing review

The following files still contain the old spelling, but they are **not user-facing website UI**:

| File | Reason |
|---|---|
| `CLIENT_FEEDBACK_PHASE10.md` | Historical Phase 10 report; intentionally preserved |
| `CLIENT_FEEDBACK_PHASE10B_FINAL.md` | Historical Phase 10B report; intentionally preserved |
| `docs/database_viewer.html` | Generated database documentation, not the public site |
| `generate_viewer.cjs` | Generator for the documentation artifact |

No old spelling remains in:
- Next.js pages/components/data,
- Laravel user-facing API messages,
- tests and Playwright expectations,
- the reviewed local dynamic content.

If the team wants historical reports and generated docs updated too, that should be a separate documentation cleanup, not a website change.

---

## 7. Production data note

No production database was accessed or modified.

The local dynamic content was corrected. When the approved frontend release is deployed, production course/topic/instructor/tool text will still contain the old spelling until an approved one-off data update is run on production.

Required production data operation (not executed):

- Update only Arabic text fields containing the term in `courses`, `course_topics`, `instructors`, `tools`, `tool_features`.
- No schema change, no migration, no row deletion.
- Take a database backup first.
- Use the same replacement rules as §2.
- Verify with a read-only search that old spelling is zero, excluding historical certificate snapshots and audit logs.
- Roll back by restoring the pre-update backup if verification fails.

---

## 8. Safety confirmation (during the local implementation)

- Local project only during implementation.
- No production deployment, restart, DNS change or production database write during implementation; the later owner-requested push is documented in §9.
- No seeders, `migrate:fresh`, `db:wipe` or destructive operations.
- No Git commit, push or PR.
- No English `Landscape` term, URL, route, slug, API endpoint, variable, class or column name changed.

---

## 9. Post-report deployment update (2026-12-06)

After this local report was written, the owner requested a push to `main`.

- Commit pushed: `08c8062` (`e7f3042..08c8062`)
- CI/CD: all build, test, audit, Trivy and image jobs passed.
- The first deploy attempt hit a transient `fetch failed` health check and rolled back automatically.
- A rerun of the failed deployment job completed successfully.
- Live public routes now return 200:
  `/`, `/training`, `/training/landscape`, `/training/irrigation`,
  `/training/technical-office`, `/volunteer`, `/portfolio`, `/about`, `/contact`.

The live **static UI** is using the new spelling. However, the production database still contains the old spelling in dynamic course titles/descriptions. Live browser checks after deployment found:

- `/training/landscape`: 14 old / 11 new occurrences
- `/training/technical-office`: 2 old / 10 new
- `/course-list`: 10 old / 12 new

No production database update was executed. The production data operation described in §7 is still required before dynamic course cards are fully consistent. A backup is mandatory before that update.


---

## 10. Reviewed production data procedure (prepared, not executed)

This procedure is for the production database only after the release is deployed and the owner approves a maintenance window. It has **not** been executed against production.

### 10.1 Preconditions

1. Confirm production still contains the old spelling in the affected fields.
2. Take a full database backup immediately before the update.
3. Confirm no newer production edits would be overwritten; the `REPLACE()` statements only change rows containing the exact old substring.
4. Do not run `migrate:fresh`, `db:wipe`, seeders or any schema change.

### 10.2 Backup

```bash
mysqldump --single-transaction --routines --triggers \
  -h <host> -u <user> -p <database> \
  > phase10c-pre-update-$(date +%Y%m%d-%H%M%S).sql
```

Keep the dump outside the web root and outside Git.

### 10.3 Idempotent data update

The single replacement covers the approved forms because `اللاندسكيب`, `للاندسكيب`, `واللاندسكيب` and `لاندسكيبنج` all contain `لاندسكيب`. Running it twice is safe: `لآندسكيب` does not contain `لاندسكيب`.

```sql
START TRANSACTION;

UPDATE courses
SET title = REPLACE(title, 'لاندسكيب', 'لآندسكيب'),
    description = REPLACE(description, 'لاندسكيب', 'لآندسكيب')
WHERE title LIKE '%لاندسكيب%' OR description LIKE '%لاندسكيب%';

UPDATE course_topics
SET title = REPLACE(title, 'لاندسكيب', 'لآندسكيب'),
    description = REPLACE(description, 'لاندسكيب', 'لآندسكيب')
WHERE title LIKE '%لاندسكيب%' OR description LIKE '%لاندسكيب%';

UPDATE instructors
SET title = REPLACE(title, 'لاندسكيب', 'لآندسكيب')
WHERE title LIKE '%لاندسكيب%';

UPDATE tools
SET short_description_ar = REPLACE(short_description_ar, 'لاندسكيب', 'لآندسكيب'),
    description_ar = REPLACE(description_ar, 'لاندسكيب', 'لآندسكيب')
WHERE short_description_ar LIKE '%لاندسكيب%' OR description_ar LIKE '%لاندسكيب%';

UPDATE tool_features
SET title_ar = REPLACE(title_ar, 'لاندسكيب', 'لآندسكيب')
WHERE title_ar LIKE '%لاندسكيب%';

COMMIT;
```

### 10.4 Verification

```sql
SELECT 'courses' AS table_name, COUNT(*) AS remaining FROM courses
WHERE title LIKE '%لاندسكيب%' OR description LIKE '%لاندسكيب%'
UNION ALL
SELECT 'course_topics', COUNT(*) FROM course_topics
WHERE title LIKE '%لاندسكيب%' OR description LIKE '%لاندسكيب%'
UNION ALL
SELECT 'instructors', COUNT(*) FROM instructors
WHERE title LIKE '%لاندسكيب%'
UNION ALL
SELECT 'tools', COUNT(*) FROM tools
WHERE short_description_ar LIKE '%لاندسكيب%' OR description_ar LIKE '%لاندسكيب%'
UNION ALL
SELECT 'tool_features', COUNT(*) FROM tool_features
WHERE title_ar LIKE '%لاندسكيب%';
```

Expected result: `0` for every row.

### 10.5 Rollback

If verification fails, restore the full pre-update dump taken in 10.2. Restoring the dump returns the affected tables to their exact pre-update values, including any rows that were edited between backup and update. Do not attempt a reverse `REPLACE()` on production without a backup, because it could alter text that already used the approved spelling before the update.
