# نظام الشهادات الذكي — تقرير التنفيذ

**التاريخ:** 2026-11-29
**النطاق:** قسم «الشهادات» في الـ Navbar → استحقاق حقيقي، إشعارات، استلام وتحميل، تحقق عام برقم الشهادة/QR، ربط بحالة التفعيل.

---

## 1. الملفات المعدّلة والمضافة

### Backend (Laravel)

| الملف | النوع | الغرض |
|---|---|---|
| `database/migrations/2026_11_29_000025_create_notifications_table.php` | جديد | جدول إشعارات Laravel القياسي + عمود `dedupe_key` فريد لمنع التكرار |
| `app/Notifications/CertificateEligibleNotification.php` | جديد | إشعار قاعدة بيانات بالعربية مع رابط `/certificates/claim` |
| `app/Services/CertificateNotificationService.php` | جديد | تخزين الإشعار مرة واحدة لكل (طالب، كورس) باستخدام `insertOrIgnore` على `dedupe_key` |
| `app/Services/CertificateEligibilityService.php` | جديد | مصدر الحقيقة للاستحقاق + الاستلام Idempotent |
| `app/Http/Controllers/Api/V1/Student/StudentCertificateEligibilityController.php` | جديد | `index` / `claim` |
| `app/Http/Controllers/Api/V1/NotificationController.php` | جديد | قائمة الإشعارات + تعليم مقروء (فردي/الكل) |
| `app/Http/Requests/V1/VerifyCertificateByNumberRequest.php` | جديد | Validation عربي لرقم الشهادة |
| `app/Console/Commands/NotifyEligibleCertificatesCommand.php` | جديد | Backfill idempotent للطلاب المستحقين قبل الميزة |
| `app/Http/Controllers/Api/V1/PublicCertificateController.php` | معدّل | إضافة `verifyByNumber` |
| `app/Services/CertificateDownloadService.php` | معدّل | `getPublicVerificationByNumber` + `verification_url` في تحقق UUID |
| `app/Services/CertificateIssuanceService.php` | معدّل | إطلاق الإشعار عند الاستحقاق (اعتماد مشروع/اختيار يدوي/استثناء/تسجيل الاسم الإنجليزي) |
| `routes/api.php` | معدّل | مسارات الاستحقاق/الاستلام/الإشعارات + تحقق عام برقم الشهادة + Throttle |

### Frontend (Next.js)

| الملف | النوع | الغرض |
|---|---|---|
| `templet/src/data/navigation.ts` | معدّل | روابط حقيقية لقسم الشهادات + `requiresCertificateAccess` وإزالة «قريباً» |
| `templet/src/lib/auth-context.tsx` | معدّل | `certificateAccess` من الباك-إند + `refreshCertificateAccess` |
| `templet/src/components/Header.tsx` | معدّل | إخفاء/إظهار القسم حسب الاستحقاق + جرس الإشعارات (ديسكتوب + درج الموبايل) |
| `templet/src/components/NotificationsBell.tsx` + `.module.css` | جديد | إشعارات داخل الموقع مع عدّاد غير المقروء وتعليم كمقروء |
| `templet/src/app/certificates/claim/page.tsx` | جديد | صفحة استلام الشهادة (Cards + حالات + Polling) |
| `templet/src/app/certificates/verify/page.tsx` | جديد | صفحة التحقق العامة برقم الشهادة |
| `templet/src/app/certificates/certificates.module.css` | جديد | تصميم البطاقات/الحالات/نتيجة التحقق بهوية الموقع |
| `dev.sh` | معدّل | تشغيل Queue Worker لتوليد PDF (`--no-queue` للتعطيل) |

### الاختبارات

| الملف | النوع |
|---|---|
| `tests/Feature/CertificateEligibilityWorkflowTest.php` | جديد — 18 اختبارًا (81 Assertion) |
| `e2e/public/certificates.spec.ts` | جديد — 5 سيناريوهات × Desktop/Mobile |

---

## 2. الـ APIs المستخدمة/المضافة

### مضافة
- `GET  /api/v1/student/certificates/eligibility` — نظرة الاستحقاق (محمي): `has_certificate_access` + عناصر الكورسات وحالتها.
- `POST /api/v1/student/certificates/claim` — استلام شهادة كورس (`course_uuid`), Idempotent.
- `GET  /api/v1/notifications` — آخر 30 إشعارًا + `unread_count`.
- `POST /api/v1/notifications/{id}/read` — تعليم إشعار كمقروء.
- `POST /api/v1/notifications/read-all` — تعليم الكل.
- `POST /api/v1/certificates/verify` — تحقق عام برقم الشهادة (Throttle 20/دقيقة).

### معاد استخدامها كما هي
- `GET  /api/v1/student/certificates` و`{uuid}` و`request-download` و`{uuid}/questionnaire`.
- `GET  /api/v1/certificates/verify/{uuid}` (QR) — أُضيف Throttle 30/دقيقة + `verification_url`.
- `GET  /api/v1/certificates/{uuid}/download?token=...` (تحميل أحادي الاستخدام).
- `POST /api/v1/admin/rounds/{round}/certificates/manual-eligibility` و`exceptions`.
- `POST /api/v1/admin/certificates/{certificate}/toggle-status` (تفعيل/تعطيل — إداري فقط).

---

## 3. طريقة تحديد الاستحقاق

الاستحقاق يُقرأ من `certificate_requests` (سجل الباك-إند المعتمد)، وليس من نسبة تقدم الواجهة:

- الحالات المعتبرة مستحقة: `awaiting_english_name`, `approved`, `processing`, `issued`.
- الطلب يُنشأ فقط عبر: اعتماد مشروع التخرج (`handleProjectApproval`)، اختيار يدوي من مدير الكورس/المشرف (`manualEligibility`)، أو استثناء إداري (`grantException`).
- الشهادات المُصدرة بدون طلب مرتبط (مثل الشهادات التاريخية المرتبطة بالطالب) تمنح وصولًا أيضًا.
- `has_certificate_access` = وجود عنصر واحد على الأقل → يتحكم في إظهار قسم الشهادات.
- الحالة المعروضة لكل كورس: `eligible` / `awaiting_english_name` / `processing` / `ready` / `failed` / `inactive`، وتُشتق من حالة الطلب + وجود الشهادة + `is_active` + وجود PDF + فشل الـ Job في `failed_jobs`.

---

## 4. طريقة إرسال الإشعارات

- `CertificateEligibleNotification` (قناة `database`) بنص عربي: «تهانينا! لقد أتممت دورة [الكورس] بنجاح…» + الرابط `/certificates/claim`.
- `CertificateNotificationService` يكتب الصف بصيغة Laravel القياسية (`notifiable_type/id`, `data`, `read_at`) مع `dedupe_key = certificate_eligible:{user_id}:{course_id}` وفهرس فريد + `insertOrIgnore` → لا تكرار حتى مع طلبات متزامنة أو تحديث الصفحة.
- يُستدعى عند الاستحقاق فقط (اعتماد مشروع/اختيار يدوي/استثناء/تسجيل الاسم)، وليس عند كل تسجيل دخول.
- الطلاب المستحقون قبل الميزة: `php artisan certificates:notify-eligible` (شُغّل: 2 إشعار، وإعادة التشغيل: 0 جديد).
- القراءة: `read_at` + جرس في الهيدر يعرض غير المقروء ويعلم كمقروء عند الفتح.

---

## 5. دورة إصدار وتحميل الشهادة

1. الطالب يضغط «استلام الشهادة» → `POST /student/certificates/claim`.
2. الباك-إند يتحقق: وجود طلب مستحق لهذا الكورس للطالب نفسه → لا شهادة سابقة (على مستوى الطلب أو الكورس) → وجود الاسم الإنجليزي الرسمي.
3. `CertificateIssuanceService::issueCertificateForRequest` يُصدر داخل Transaction: رقم تسلسلي عالمي، Snapshot للقالب، Grant تحميل أولي، ثم `GenerateCertificatePdfJob` على Queue قاعدة البيانات.
4. الواجهة تعرض «جارٍ تجهيز الشهادة» وتعيد الاستعلام كل 6 ثوانٍ.
5. عند اكتمال الـ Job (PDF + `pdf_generated_at`) تصبح الحالة `ready` ويظهر زر التحميل.
6. التحميل عبر `request-download` (يتطلب استبيان تقييم الدورة كما في النظام الحالي) ثم رابط موقّع قصير العمر وأحادي الاستخدام.
7. الضغط المتكرر يعيد نفس الشهادة (`200`) بلا رقم جديد وبلا Job جديد.

---

## 6. التحقق العام والتفعيل/التعطيل

- `/certificates/verify` صفحة عامة (بلا تسجيل دخول) بعنوان «التحقق من صحة الشهادة» وحقل رقم + زر.
- الرقم غير الموجود → «لم يتم العثور على شهادة مطابقة لهذا الرقم…» (404).
- الشهادة المعطلة → «هذه الشهادة غير مفعّلة حاليًا، ولا يمكن اعتمادها كشهادة سارية.» (200 + `status: inactive`, بلا أي بيانات شخصية).
- الشهادة النشطة → الاسم/الكورس/الرقم/تاريخ الإصدار + «معتمدة وصالحة».
- QR الحالي (UUID) يفتح `/certificates/verify/{uuid}` ويعمل كما هو؛ وإدخال UUID في صفحة التحقق يحوّل تلقائيًا لهذا المسار.
- التفعيل/التعطيل يبقى عبر `toggle-status` الإداري، والتحقق يقرأ الحالة من قاعدة البيانات في كل طلب (بلا كاش) → التغيير فوري.
- الحماية: Throttle على التحقق، Validation عربي، منع تسريب الحقول الخاصة، و`Gate` للملكية على مسارات الطالب.

---

## 7. نتائج الاختبارات

| الاختبار | النتيجة |
|---|---|
| `CertificateEligibilityWorkflowTest` (18 اختبارًا) | ✅ 18/18 |
| `CertificateManagementTest` + `AcademyFrontendTest` + `QrCodeIntegrationTest` + `Phase02b3EndToEndAcceptanceTest` مع الجديد | ✅ 81 اختبارًا / 472 Assertion |
| `npx tsc --noEmit` (templet) | ✅ exit 0 |
| `npx tsc -p tsconfig.e2e.json --noEmit` | ✅ exit 0 |
| `bash -n dev.sh` | ✅ exit 0 |
| Playwright `e2e/public/certificates.spec.ts` Desktop + Mobile | ✅ 10/10 |

تغطية الاختبارات: طالب جديد بلا وصول، كورس غير مكتمل، طلب مرفوض، استحقاق يفتح القسم، إشعار واحد فقط + حالة القراءة، استلام مرة واحدة + Job واحد، منع شهادة ثانية لنفس الكورس، كورسان مستحقان، منع الوصول لشهادة طالب آخر، اشتراط الاسم الإنجليزي، تحقق نشط/معطل/إعادة تفعيل/غير موجود، التحقق بلا تسجيل دخول، رابط QR، تحميل PDF بأحادي استخدام، وحالات `processing/ready/inactive` في الواجهة.

---

## 8. نقاط تحتاج استكمالًا / ملاحظات

1. **Backfill الإشعارات** شُغّل على قاعدة `academy_e2e_test`. في بيئة أخرى: `php artisan certificates:notify-eligible` بعد النشر.
2. **Queue Worker**: لم يكن يعمل قبل التغيير؛ أُضيف إلى `dev.sh`. السيرفرات الحالية بدأت قبل التعديل، فتلزم إعادة تشغيل `./dev.sh --restart` ليبدأ العامل.
3. **تجربة دورة الإصدار الكاملة على بيانات حقيقية** (ضغط → PDF → تحميل) لم تُجرَّب للمستخدمين الحاليين لأن كل شهاداتهم صادرة بالفعل (المسار Idempotent فقط). الدورة الكاملة مغطاة باختبارات الـ Backend مع Queue حقيقي في `Phase02b3`.
4. **صفحة `/user/certificates` القديمة** بقيت كما هي (استبيان التقييم، الاسم الإنجليزي، المطالبات التاريخية) لتجنّب كسر التدفق المعتمد؛ صفحة الاستلام الجديدة تحيل إليها عند الحاجة.
5. تحذيرات hydration القديمة (`data-tag-assistant-prod-present`) وتحذير `key` لم تُعالج (خارج النطاق).

### تصحيح لاحق (2026-11-29): موضع لوحة الإشعارات

- كانت اللوحة تُفتح خارج الشاشة من جهة اليسار (قائمة مقطوعة ونص غير مقروء) بسبب `inset-inline-start: 0` داخل RTL، ولأن درج الموبايل يستخدم `transform` فلا يصلح معه `position: fixed` داخليًا.
- الحل: تُعرض اللوحة عبر `createPortal` إلى `<body>` مع حساب الموضع من زر الجرس (يمين/يسار/عرض) وتقييده داخل نافذة العرض، وإعادة الحساب عند التمرير/تغيير الحجم.
- تحسين القراءة: كسر الكلمات اللاتينية الطويلة (`overflow-wrap: anywhere`) و`dir="auto"` لكل عنوان/نص إشعار.
- تحقق: اختبار Playwright جديد يؤكد بقاء اللوحة داخل حدود الشاشة واتجاهها RTL على Desktop وMobile (10/10 ناجحة) + `tsc` exit 0.
