# AI Worklog — Academy (Landscape Technical Office LMS)

> ملف استمرارية العمل بين الجلسات. **اقرأه أولًا** في أي جلسة جديدة، ثم افحص الملفات الفعلية قبل أي تنفيذ.
> الذاكرة ليست مصدرًا للحقيقة: المصدر هو الكود وحالة `git` والأوامر المُنفَّذة.

---

## 1. بروتوكول العمل (إلزامي)

1. **قبل البدء:** اقرأ هذا الملف، ثم `git status --short` + الملفات المذكورة في «آخر نقطة توقف».
2. **لا تعتمد على الذاكرة وحدها:** لا تستبدل كودًا أو قرارًا بناءً على ما هو مكتوب هنا فقط؛ تحقّق من الملف الفعلي أولًا.
3. **بعد كل مرحلة مكتملة:** حدّث «الحالة الحالية» + أضف سطرًا واحدًا في «سجل المراحل». لا تكرر معلومات قديمة.
4. **لا تُعلن مهمة مكتملة بلا تحقق فعلي:** أمر مُنفَّذ ومخرجاته (exit code / استجابة HTTP / قياس) هي الدليل، لا النية.
5. **لا تُسجّل هنا أسرارًا** (قيم `.env`، مفاتيح API، كلمات مرور).
6. **نطاق التغيير:** أقل تعديل يحقق المطلوب، مع الحفاظ على التبعيات والإعدادات القائمة.

---

## 2. بنية المشروع والقرارات التقنية

### الطبقات

| الطبقة | المسار | التقنية |
|---|---|---|
| Backend / API | `app/`, `routes/`, `database/` | Laravel 13.24، PHP 8.5، PHPUnit 12 |
| Frontend (التطبيق الفعلي) | `templet/` | Next.js 16.4.6 (App Router, Turbopack) + React 19.3 |
| أصول قديمة | `resources/`, `public/build/` | Vite 8 + TailwindCSS 4 + Alpine (Blade أُزيل تدريجيًا) |
| تشغيل التطوير | `dev.sh` | Laravel على `8000` + Next على `3000` معًا، مع `--stop` / `--restart` |

- نقطة الدخول للمستخدم: `http://localhost:3000` (Next)، والباك-إند `http://127.0.0.1:8000` (Laravel API + `/storage`).
- `templet/next.config.ts` يعمل rewrites لـ `/storage/*` نحو `BACKEND_INTERNAL_URL` (افتراضيًا `http://127.0.0.1:8000`)، و`typescript.ignoreBuildErrors: true` لأن فحص الأنواع يُنفَّذ منفصلًا بـ `tsc --noEmit`.
- `package.json` في الجذر يشغّل `./dev.sh` عبر `npm run dev` / `npm start`.

### قرارات تقنية مهمة

1. **BFF داخل Next بدل اتصال مباشر من المتصفح بالباك-إند:**
   - المتصفح يتكلم مع `/api/*` على نفس الأصل، و`templet/src/app/api/v1/[...path]/route.ts` يمرّرها إلى Laravel بـ `cache: "no-store"`.
   - الجلسة في cookie باسم `academy_session` (httpOnly)، و`templet/src/lib/api.ts` يُمرّرها. لا توكنات في `localStorage`.
2. **حالة المصادقة عميلية مع تخزين مؤقت:** `templet/src/lib/auth-context.tsx` يحفظ المستخدم في `sessionStorage` (`academy_user_cache`) ويستدعي `/api/auth/me` مرة واحدة عند mount → يقلّل وميض الواجهة عند التنقل. `/api/auth/me` يرجع `401` سريعًا إن لم يوجد توكن.
3. **`templet/src/app/loading.tsx`** = حدود تحميل عامة لكل المسارات (سبينر RTL) بدل شاشة بيضاء أثناء أول تجميع للصفحة.
4. **تسخين المسارات في `dev.sh`:** في وضع التطوير، Next يُجمّع كل مسار عند أول طلب فقط (on-demand compile). لذلك `dev.sh` يطلب المسارات الرئيسية في الخلفية بعد الجهوزية (`--no-warmup` لتعطيله).
5. **القرص بطيء:** المشروع على `/mnt/Felo` (fuseblk/NTFS) بكتابة ≈ 87 MB/s مقابل ≈ 2.8 GB/s في `/tmp` — لذلك أي شيء يلمس `.next` (≈1.4G) مكلف، وبناء الإنتاج على هذا القرص بطيء.
6. **تفضيل التعديل الجراحي:** لا refactor شامل لتحويل الصفحات إلى Server Components؛ 32 من 45 صفحة `"use client"` وهذا مقصود حاليًا لتقليل المخاطر.
7. **الاختبارات:** PHPUnit في `tests/Feature` (Laravel)، Playwright في `e2e/` + `playwright.config.ts`، وسكربتات تحقق في الجذر (`verify_academy_comprehensive.cjs` وغيرها).
8. **تقارير المراحل** تُحفظ في `docs/implementation-reports/` بصيغة `YYYY-MM-DD-<slug>.md` — هذا الملف (AI_WORKLOG) للاستمرارية فقط وليس بديلًا عنها.

---

## 3. الحالة الحالية

**المرحلة النشطة:** صلاحيات القائمة الرئيسية (Role-Based Navigation) + حماية مسارات الأدمن — مكتملة ومُتحقَّق منها، غير مُعمَّلة commit.
**آخر تقرير:** `docs/implementation-reports/2026-11-29-navbar-role-based-navigation.md`.

### ملخص مرحلة Navbar permissions

- `templet/src/lib/navigation-access.ts` (جديد) + `requiresAuth`/`requiresAdmin` في `navigation.ts` + فلترة واحدة في `Header` للديسكتوب والموبايل.
- `templet/src/app/admin/layout.tsx` (جديد): زائر → signin، طالب → 403، أدمن → المحتوى.
- `routes/web.php`: مجموعة `/admin` القديمة أصبحت `auth` + `AdminMiddleware`.
- `AdminNavigation`: `is_supervisor` لم يعد يُفترض `true`.
- تحقق: PHPUnit 79+34 ناجحة، Playwright Desktop/Mobile 18/18، tsc ناجح.
**التقرير الكامل:** `docs/implementation-reports/2026-11-29-certificates-smart-system.md` (المصدر التفصيلي لهذه المرحلة).

### ملفات مرحلة الشهادات (جديدة)

- Backend: `app/Services/CertificateEligibilityService.php`، `app/Services/CertificateNotificationService.php`، `app/Notifications/CertificateEligibleNotification.php`، `app/Http/Controllers/Api/V1/Student/StudentCertificateEligibilityController.php`، `app/Http/Controllers/Api/V1/NotificationController.php`، `app/Http/Requests/V1/VerifyCertificateByNumberRequest.php`، `app/Console/Commands/NotifyEligibleCertificatesCommand.php`، `database/migrations/2026_11_29_000025_create_notifications_table.php`.
- Frontend: `templet/src/app/certificates/claim/page.tsx`، `templet/src/app/certificates/verify/page.tsx`، `templet/src/app/certificates/certificates.module.css`، `templet/src/components/NotificationsBell.tsx` (+ css).
- اختبارات: `tests/Feature/CertificateEligibilityWorkflowTest.php`، `e2e/public/certificates.spec.ts`.

### ملفات مرحلة الشهادات (معدّلة)

- `routes/api.php` (مسارات الاستحقاق/الاستلام/الإشعارات + تحقق برقم الشهادة + Throttle)، `app/Http/Controllers/Api/V1/PublicCertificateController.php`، `app/Services/CertificateDownloadService.php`، `app/Services/CertificateIssuanceService.php` (إطلاق الإشعار عند الاستحقاق).
- `templet/src/data/navigation.ts`، `templet/src/lib/auth-context.tsx`، `templet/src/components/Header.tsx`، `dev.sh` (Queue Worker + `--no-queue`).

### قرارات هذه المرحلة

1. الاستحقاق يُقرأ من `certificate_requests` (نفس شروط إتمام النظام: اعتماد المشروع أو اختيار إداري أو استثناء) — لا من نسبة تقدم الواجهة.
2. قسم الشهادات يظهر عبر `has_certificate_access` القادم من الباك-إند فقط (ضيف/طالب بلا استحقاق = مخفي بالكامل، بلا «قريبًا»).
3. الإشعار يُخزَّن في جدول `notifications` القياسي مع `dedupe_key` فريد (طالب+كورس) و`insertOrIgnore` → لا تكرار.
4. الاستلام Idempotent: تحقق ملكية + استحقاق + منع شهادة ثانية لنفس الكورس قبل الإصدار.
5. التحقق العام برقم الشهادة أو UUID/QR يقرأ الحالة من قاعدة البيانات في كل طلب (تعطيل/تفعيل فوري)، بلا بيانات شخصية عند التعطيل.

### التحقق المنفَّذ لهذه المرحلة

- `php artisan test` على 5 ملفات (الجديد + CertificateManagement + AcademyFrontend + QrCode + Phase02b3) → 81 اختبارًا / 472 Assertion ناجحة.
- `npx tsc --noEmit` (templet) و`npx tsc -p tsconfig.e2e.json --noEmit` → exit 0.
- Playwright `e2e/public/certificates.spec.ts` على Desktop + Mobile → 10/10.
- `bash -n dev.sh` → exit 0. `php artisan certificates:notify-eligible` شُغّل مرة: 2 إشعار، وإعادة التشغيل: 0 جديد (Idempotent).
- **لم يُجرَّب** ضغط «استلام الشهادة» على مستخدم حقيقي جديد (كل الشهادات الحالية صادرة)؛ دورة الإصدار/PDF مغطاة باختبارات Backend.

---

## 3.b المرحلة السابقة: latency التنقل (2026-11-29، سابقة)

### ملفات مرحلة latency

| الملف | الحالة | التغيير |
|---|---|---|
| `templet/src/app/loading.tsx` | جديد (untracked) | حدود تحميل عامة RTL (سبينر + «جارٍ تحميل الصفحة...») |
| `dev.sh` | معدّل (M) | كتلة تسخين 14 مسارًا في الخلفية قبل رسالة READY + خيار `--no-warmup` |

بقية ملفات `git status` المعدّلة/الجديدة تنتمي لمراحل سابقة (Tools CMS، إزالة Blade، E2E) وليست من هذا التغيير.

### التشخيص (بالقياس، لا بالتخمين)

- Laravel مباشرة ≈ 13ms، و`/api/v1/courses` عبر BFF ≈ 25ms → **الباك-إند والمصادقة ليسا السبب**.
- صفحة مُسخّنة (warm) = 40–180ms، بينما أول طلب (cold) قبل الإصلاح: `/course-list` 13.4s، `/contact` 13.7s، `/single-course` 10.1s، `/signup` 7.8s، `/forgot-password` 4.2s، `/gallery` 2.4s.
- سجل `.next/dev/logs/next-development.log` يظهر `○ Compiling /...` و`✓ Compiled in 12.7s`.
- استُبعدت الأسباب الأخرى: `next/font/google` ≈ 0.3s فقط.
- **السبب:** التجميع عند الطلب (on-demand compile) في وضع التطوير + قراءة/كتابة بطيئة على NTFS.

### التحقق المنفَّذ

- `bash -n dev.sh` → exit 0.
- `npx tsc --noEmit` داخل `templet/` → exit 0.
- جميع مسارات `WARMUP_ROUTES` رجّعت HTTP 200، والمرور الثاني استغرق 45–180ms.
- إعادة تحقق عند إنشاء هذا الملف (السيرفرات قائمة): `bash -n dev.sh` = 0، `tsc --noEmit` = 0، وعيّنة مسارات ساخنة: `/` 168ms، `/about` 107ms، `/course-list` 103ms، `/contact` 91ms، `/tools` 234ms، `/user/dashboard` 63ms — كلها 200.
- **لم يُجرَّب** النقر الفعلي في المتصفح لقياس التنقل من واجهة المستخدم (قياسات HTTP فقط).

### مشكلات متبقية / معروفة

- تحذيرات hydration mismatch في سجل dev من إضافة المتصفح (`data-tag-assistant-prod-present`) — ليست من كود المشروع، لم تُعالج.
- تحذير React: `Each child in a list should have a unique "key" prop` — لم يُحدد مصدره بعد.
- Next يحذّر بشأن `scroll-behavior: smooth` بدون `data-scroll-behavior="smooth"` على `<html>` — لم يُعالج.
- صفحات `admin/*` **غير مشمولة** في التسخين (مقصود: تحتاج جلسة أدمن).

---

## 4. آخر نقطة توقف والخطوة التالية

**آخر نقطة توقف:** اكتمل نظام الشهادات الذكي (Backend + Frontend + اختبارات) وتحقق منه بالأوامر أعلاه. قاعدة البيانات: migration `notifications` مُطبَّقة على `academy_e2e_test`، وBackfill الإشعارات مُنفَّذ. سيرفرات التطوير تعمل (Laravel 8000، Next 3000) لكن بدأت **قبل** إضافة Queue Worker.

**الخطوة التالية مباشرة (واحدة فقط، عند طلب المستخدم):**
1. `./dev.sh --restart` ليبدأ Queue Worker فعليًا، ثم تجربة استلام شهادة لمستخدم مستحق جديد (ضغط → PDF → تحميل) لمراقبة الحالة `processing → ready`.
2. على أي بيئة جديدة: `php artisan migrate --force` ثم `php artisan certificates:notify-eligible` ثم تشغيل `queue:work`.
3. عند الحاجة إلى commit: ملفات مرحلة الشهادات فقط (المذكورة في §3) + `dev.sh` + `templet/src/app/loading.tsx` — دون باقي الملفات المعلّقة من مراحل أخرى.

---

## 5. سجل المراحل

| التاريخ | المرحلة | النتيجة | تحقق |
|---|---|---|---|
| 2026-11-27 | E2E acceptance للـ Academy (سابق) | تقارير في `docs/implementation-reports/` | تقرير |
| 2026-11-28 | Tools CMS + مراجعة UI/UX للأدمن والطالب (سابق) | تقارير في `docs/implementation-reports/` | تقرير |
| 2026-11-29 | إصلاح latency التنقل بين الصفحات | `loading.tsx` + تسخين المسارات في `dev.sh` | `bash -n` ✅، `tsc --noEmit` ✅، كل المسارات 200 في 45–180ms ✅، لم يُجرَّب النقر في المتصفح |
| 2026-11-29 | نظام الشهادات الذكي (استحقاق/إشعارات/استلام/تحقق عام) | 6 APIs جديدة + 3 خدمات + صفحتان + جرس إشعارات + Backfill | PHPUnit 81/81 ✅، tsc (web+e2e) ✅، Playwright Desktop+Mobile 10/10 ✅ |
| 2026-11-29 | Role-Based Navigation + حماية الأدمن | فلترة القائمة حسب الدور + Admin layout guard + تأمين `/admin` في Laravel | PHPUnit 113 ✅ (79+34)، Playwright Desktop/Mobile 18/18 ✅، tsc ✅ |
