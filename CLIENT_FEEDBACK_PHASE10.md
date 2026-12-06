# CLIENT FEEDBACK — PHASE 10

Date: 2026-12-06  
Scope: local development implementation and verification only  
Not performed: production writes, deployments, service restarts, DNS changes, Git commits/pushes/PRs

---

## 1. Request status

| Ref | Client request | Status |
|---|---|---|
| A1 | Replace "خبرة واعتماد هندسي" with the exact new sentence | **Completed** |
| A2 | Keep "تدريب احترافي وتصميم متخصص" | **Completed / preserved** |
| A3 | Update company description exactly | **Completed** |
| A4 | Keep company wording consistent without repetition | **Completed** |
| A5 | Prefer "اللآندسكيب" spelling | **Awaiting approval** — recommended labels documented below; no blind replacement |
| B1 | Four distinct homepage pathways | **Completed** — four distinct destinations |
| B2 | Landscape pathway scoped content | **Completed** — filtered by `training_program=landscape_design` |
| B3 | Irrigation pathway scoped content | **Completed** — filtered by `training_program=irrigation` |
| B4 | Technical Office pathway scoped content | **Completed** — filtered by `training_program=technical_office_diploma` |
| B5 | Volunteer programs page | **Completed structurally; awaiting YouTube course URLs** |
| B6 | Preserve records and admin maintainability | **Completed** — no course records changed; existing CMS fields reused |
| C | Delivery wording | **Completed** — all public labels now use "أونلاين مباشر + تسجيلات المحاضرات" |
| D1 | Remove public phone-call actions | **Completed** — no `tel:` links remain |
| D2/D3 | Prioritize and inspect WhatsApp | **Completed** — primary and training numbers documented |
| D4 | No misleading duplicate WhatsApp labels | **Completed** — distinct numbers kept with distinct purposes |
| D5 | Preserve primary number | **Completed** — `+20 108 0537 163` retained as customer service |
| D6 | Prepare second number without inventing | **Awaiting owner confirmation** — existing training number documented, no new number invented |
| D7 | Email identity and delivery check | **Awaiting final address** — exact current value reported; delivery not verified |
| D8 | "Tech Office" email identity | **Awaiting final address** — no routing changed |
| E | Legal documents section | **Awaiting approved public documents** — section prepared with pending status and optional file links |
| F1 | Diploma-specific thumbnail | **Completed with existing diploma image** — owner visual approval still recommended |
| F2 | Remove "السعر عند الاستفسار" | **Completed** — all occurrences removed |
| F3 | Do not invent a replacement price | **Completed** — zero-price courses show no price |
| F4 | Preserve registration CTAs | **Completed** |
| F5 | Three student-work groups | **Partial** — tabs implemented; landscape data present, irrigation and Technical Office awaiting authorized work |
| F6 | Reuse gallery components | **Completed** — existing marquee/lightbox reused |
| F7 | Do not duplicate unrelated work | **Completed** — no unrelated images used for missing groups |
| F8 | Do not reorder page | **Completed** — ordering unchanged |
| G1 | Design services introduction | **Completed** — added to `/portfolio#services` |
| G2 | Portfolio/projects | **Completed** — existing galleries preserved |
| G3 | Why-choose-us in service context | **Completed** — existing section reused |
| G4 | WhatsApp design consultation CTA | **Completed** |
| G5 | Contact form transparency | **Completed** — opens WhatsApp with a prefilled message; no false "sent" claim |
| H | Desktop/mobile verification | **Completed** — see §8 |
| I | Production safety | **Completed** — no production writes/deployments |

---

## 2. Exact modified files

```
templet/src/app/contact/page.tsx
templet/src/app/single-course/page.tsx
templet/src/app/volunteer/page.tsx                         (new)
templet/src/components/CategoriesSection.tsx
templet/src/components/Footer.tsx
templet/src/components/HeroSection.tsx
templet/src/components/about/AboutContact.tsx
templet/src/components/about/AboutLegal.tsx
templet/src/components/admin/CourseClassificationFields.tsx
templet/src/components/instructors/InstructorCoursesList.tsx
templet/src/components/portfolio/PortfolioClient.tsx
templet/src/components/training/DynamicProgramCourses.tsx
templet/src/components/training/TraineeWorkSection.tsx
templet/src/data/about.ts
templet/src/data/categories.tsx
templet/src/data/footer.ts
templet/src/data/instructors.ts
templet/src/data/navigation.ts
templet/src/data/training.ts
```

No Laravel backend, policy, certificate, license, database, or migration files were changed in Phase 10.

---

## 3. Before/after screenshots

Directory: `screenShot/phase10-before/` and `screenShot/phase10-after/`.

| Page | Before | After |
|---|---|---|
| Home | `phase10-before/home.png` | `phase10-after/home.png` |
| Training | `phase10-before/training.png` | `phase10-after/training.png` |
| Course list | `phase10-before/course-list.png` | `phase10-after/course-list.png` |
| Portfolio / design services | `phase10-before/portfolio.png` | `phase10-after/portfolio.png` |
| Irrigation design page | `phase10-before/designs-irrigation.png` | `phase10-after/designs-irrigation.png` |
| About / legal | `phase10-before/about.png` | `phase10-after/about.png` |
| Contact | `phase10-before/contact.png` | `phase10-after/contact.png` |
| Category | `phase10-before/category.png` | `phase10-after/category.png` |
| Volunteer | did not exist | `phase10-after/volunteer.png` |

Mobile after screenshots: `phase10-after/mobile-home.png`, `mobile-training.png`, `mobile-portfolio.png`, `mobile-contact.png`, `mobile-volunteer.png`.

All screenshots are full-page desktop (1440×900) except the mobile set (390×844).

---

## 4. Route mapping for the four training pathways

| Homepage pathway | Destination | Scoped content |
|---|---|---|
| تصميم اللاندسكيب | `/training#landscape` | `DynamicProgramCourses` filtered by `training_program=landscape_design` (8 courses) |
| تصميم شبكات الري | `/training#irrigation` | Filtered by `training_program=irrigation` (2 courses) |
| دبلومة المكتب الفني | `/training#technical-office` | Filtered by `training_program=technical_office_diploma` (1 course) |
| البرامج التطوعية | `/volunteer` | New page; three program cards awaiting approved YouTube course/playlist URLs |

Main navigation and footer now link to these destinations. `HeroSection` "خدمات التصميم" now goes to `/portfolio#services`, separating commercial design from training.

### Course-to-pathway data

No course records were edited. Existing `courses.training_program` values provide the assignments:

- `landscape_design`: 8 published courses
- `irrigation`: 2 published courses
- `technical_office_diploma`: 1 published course
- `general`: 1 legacy Photoshop course
- `volunteer`: 0 database courses; volunteer content is external YouTube-based

If the legacy Photoshop course or any future course should belong to a pathway, the assignment must be approved and set through the existing admin classification field.

---

## 5. WhatsApp and email findings

### WhatsApp

| Purpose | Number / link | Notes |
|---|---|---|
| Customer service (primary) | `+20 108 0537 163` — `https://wa.me/201080537163` | Retained; footer, contact page, About, design CTA |
| Training/instructor inquiries | `+20 102 148 1109` — `https://wa.me/201021481109` | Existing number used in six training/instructor CTAs; not invented |
| Community group | `https://chat.whatsapp.com/C891jJY2quAAglD0Fk5eib` | Existing group link, not a phone number |

- All `tel:` links and phone-call CTAs were removed.
- The two WhatsApp numbers are different and serve different purposes; no duplicate label claims they are the same customer-service line.
- The existing training number remains in the training/instructor CTAs; its final public role and label need owner approval. No new number was invented.

### Email

- Exact current address: `info@landscape-technical-office.com`
- Configured in `templet/src/data/footer.ts` and `templet/src/data/about.ts`.
- Domain has Hostinger MX records (`mx1.hostinger.com`, `mx2.hostinger.com`).
- **Delivery has not been verified** by sending a real message; MX existence alone is not delivery proof.
- The owner's requested "Tech Office" identity is **not applied** yet because the final address was not supplied. No mail routing was changed.

---

## 6. Legal documents

`/about#legal` now clearly separates the registration claim from the unpublished public documents:

- Commercial-registry and tax-card cards show **"بانتظار الاعتماد"** instead of "معتمد رسمياً".
- The section states that no document will be published before the owner approves the public version and removes unauthorized personal identifiers.
- The component supports an optional `fileUrl` for a future approved preview/download; no URL is currently set.
- **Missing:** approved, redacted public PDFs/images for the commercial registry and tax card.

---

## 7. Content changes

### Homepage

- Trust label: **"رؤية هندسية بإشراف مهندس إسلام الشاعر"**.
- Heading preserved: **"تدريب احترافي وتصميم متخصص في مجال اللاندسكيب"**.
- Company description: **"شركة مسجلة رسمياً متخصصة في تقديم خدمات تدريبية وفنية في مجال اللاندسكيب"**.
- Footer and About introduction use the same approved description without duplicating it in multiple homepage blocks.

### A5 spelling recommendation

Recommended visible spelling: **"اللآندسكيب"** (with آ).  
Relevant labels that contain "اللاندسكيب" include the hero eyebrow/description, category cards, training headings/descriptions, about text, footer, portfolio copy and contact copy.

This was **not globally replaced** because the client also supplied the exact A3 company description containing "اللاندسكيب" without آ. Database values, slugs, URLs, identifiers and course titles were not changed. The spelling needs one explicit approval pass.

### Delivery labels

Public labels now use **"أونلاين مباشر + تسجيلات المحاضرات"** across:

- program cards,
- landscape/irrigation/Technical Office sections,
- course cards and details,
- instructor course lists,
- admin delivery labels.

No old "Live Only" / "أونلاين فقط" public wording remains. No price difference between live and recorded access was introduced.

### Prices

All public occurrences of **"السعر عند الاستفسار"** were removed. Zero-price records no longer display a fallback price claim; positive prices still display normally. No price was invented.

### Technical Office thumbnail

The category card now uses the existing diploma-specific image:

`/images/courses/technical-office-diploma.jpg`

It no longer uses the generic landscape category image. Owner visual sign-off is still recommended.

### Student work

The showcase now has three tabs:

1. **Landscape** — existing approved student-work marquee and lightbox.
2. **Irrigation** — empty state: authorized student work still required.
3. **Technical Office** — empty state: authorized student work still required.

No commercial portfolio images were relabeled as student work. No unrelated projects were duplicated into missing categories.

---

## 8. Verification

| Check | Result |
|---|---|
| PHPUnit | **352 / 352 passed**, 1,874 assertions |
| TypeScript `tsc --noEmit` | clean |
| Next production build | successful |
| Playwright public site health | **6 / 6 passed** |
| Desktop custom checks | all target pages 200, 0 console errors |
| Mobile custom checks | 390×844, **0 horizontal overflow** on all tested pages |
| Homepage exact trust text | found once |
| Homepage pathway links | `/training#landscape`, `/training#irrigation`, `/training#technical-office`, `/volunteer` |
| Old delivery wording | 0 occurrences |
| "السعر عند الاستفسار" | 0 occurrences |
| `tel:` links | 0 occurrences |
| Contact form | opens `api.whatsapp.com` with prefilled primary number |
| Student-work tabs | landscape populated; irrigation and Technical Office show approved empty states |
| Legal section | pending-status text visible; no document links published |
| Volunteer page | 200, title "البرامج التطوعية" |

Note: tests were run against the local development site and local database only. No production data was read or written in this phase.

---

## 9. Required production migration

**None for Phase 10.** The implementation uses existing `courses.training_program`, existing CMS/admin fields, and frontend/data-file changes. No schema change or backfill was added.

If the owner later changes course-to-pathway assignments, that is a data operation through the existing administration interface, not a migration. If a future requirement adds a new database column, it should ship as an additive migration with backup and rollback steps.

---

## 10. Controlled deployment instructions (after approval)

1. Review this report and the before/after screenshots.
2. Obtain approval for outstanding content: YouTube URLs, legal PDFs, authorized irrigation/Technical Office student work, final diploma artwork, second WhatsApp role, and final "Tech Office" email.
3. Build locally/isolated staging:
   ```bash
   cd templet
   npm ci
   npm run build
   ```
4. Deploy only the approved frontend build; **no database migration is required**.
5. Restart the Next.js service through the approved deployment process; do not restart production directly from this workspace.
6. Smoke-test:
   - `/` text and four pathway links,
   - `/training#landscape`, `#irrigation`, `#technical-office`,
   - `/volunteer`,
   - `/portfolio#services`,
   - `/contact` WhatsApp behavior,
   - `/about#legal` pending status,
   - mobile at 390px and desktop at 1440px.
7. Roll back by restoring the previous Next.js build; no database rollback is needed.

**No production deployment, restart, DNS change, database write, commit, push or PR was performed in Phase 10.**
