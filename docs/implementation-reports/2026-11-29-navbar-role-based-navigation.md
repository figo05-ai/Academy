# Role-Based Navigation & Admin Authorization — تقرير

**التاريخ:** 2026-11-29

---

## 1. الملفات المعدّلة/المضافة

| الملف | النوع | التغيير |
|---|---|---|
| `templet/src/data/navigation.ts` | معدّل | خصائص ظهور لكل عنصر: `requiresAuth` (لوحة المتدرب)، `requiresAdmin` (شهاداتي المعتمدة، مركز إدارة الأكاديمية، إدارة الكورسات والمحتوى). لم تتغير الأسماء أو الترتيب |
| `templet/src/lib/navigation-access.ts` | جديد | مصدر واحد لفلترة القائمة حسب `user.is_admin` القادم من الباك-إند (مع حذف أي Dropdown يصبح فارغًا) |
| `templet/src/components/Header.tsx` | معدّل | يستخدم فلترة الأدوار في الديسكتوب والموبايل (نفس القائمة `visibleNavigationItems` في المكانين) |
| `templet/src/app/admin/layout.tsx` | جديد | Guard لكل مسارات `/admin/*`: زائر → تحويل إلى `/signin?redirect=…`، طالب → شاشة 403 عربية، ولا تُركَّب صفحات الأدمن أصلًا |
| `templet/src/components/admin/AdminNavigation.tsx` | معدّل | أدوات المشرف العام (`is_supervisor`) لم تعد تظهر افتراضيًا قبل تأكيد الدور من الباك-إند |
| `routes/web.php` | معدّل | مجموعة `/admin` القديمة (روابط redirect) أصبحت داخل `auth` + `AdminMiddleware` |
| `tests/Feature/AdminNavigationAuthorizationTest.php` | جديد | 7 اختبارات صلاحيات |
| `tests/Feature/AcademyFrontendTest.php` | معدّل | اختبارات روابط الأدمن العميقة تُنفّذ الآن كأدمن مسجل (السلوك الجديد يتطلب تسجيل دخول) |
| `e2e/public/navigation-access.spec.ts` | جديد | 4 سيناريوهات × Desktop/Mobile |

## 2. الصلاحيات لكل نوع مستخدم

- **زائر:** كل المحتوى العام فقط (كورساتنا، أعمال المتدربين، معرض المشاريع، فريقنا، لماذا تختارنا، التقييمات، الأدوات، التحقق العام من الشهادة). لا «لوحة متابعة المتدرب» ولا أي رابط إداري.
- **طالب:** كل العام + «لوحة متابعة المتدرب» + قسم الشهادات الذكي (`/certificates/claim`) عند الاستحقاق من الباك-إند. لا روابط إدارة.
- **أدمن/مشرف:** كل العام + مركز إدارة الأكاديمية + إدارة الكورسات والمحتوى + الشهادات المعتمدة، وأدوات المشرف العام داخل لوحة الإدارة حسب `is_supervisor`.

## 3. المسارات المحمية

- API: `Route::prefix('v1/admin')` محمي أصلًا بـ `auth:sanctum,web` + `AdminMiddleware` → زائر 401، طالب 403، أدمن 200 (مُتحقَّق بالاختبارات).
- Web (Laravel): كل `/admin`, `/admin/academy/*`, `/admin/users*` أصبحت تحت `auth` + `AdminMiddleware` → زائر 302 إلى `/login` ثم `/signin`، طالب 403.
- Next: `/admin/*` عبر `app/admin/layout.tsx` → 403 UI للطالب، تحويل للزائر.
- خدمات الطالب والشهادات لم تُضف إليها قيود جديدة: `/student/certificates/*`, `/notifications`, `request-download`, والتحقق العام برقم الشهادة/QR تعمل كما كانت.

## 4. نتائج الاختبارات

| الحالة | النتيجة |
|---|---|
| زائر → API إداري | 401 ✅ |
| طالب → API إداري (قراءة/إنشاء/استيراد) | 403 ✅ |
| أدمن → API إداري | 200 ✅ |
| زائر → `/admin/academy` | 302 إلى `/login` ✅ |
| طالب → `/admin/academy`, `/admin/users` | 403 ✅ |
| أدمن → صفحات الإدارة القديمة | 302 إلى واجهة Next ✅ |
| طالب يستلم شهادته / خدمات الشهادات | تعمل ✅ (اختبارات الشهادات كاملة) |
| التحقق العام برقم/QR بدون تسجيل دخول | يعمل ✅ |

- `php artisan test` على AdminNavigation + AcademyFrontend + CertificateEligibility + CertificateManagement: **79 اختبارًا / 387 Assertion** ✅
- حِزم إضافية (Phase04BUserManagement + BackendSecurityIntegrity + Admin license + ToolsPermission): **34 / 153** ✅
- `npx tsc --noEmit` (templet) و`tsc -p tsconfig.e2e.json` → exit 0 ✅

## 5. Desktop & Mobile

Playwright على Chromium Desktop + Pixel 5 (18 اختبارًا): زائر لا يرى روابط الإدارة، طالب يرى لوحة المتابعة فقط ويحصل على 403 من الصفحة وAPI، أدمن يرى ويفتح الإدارة، والتحقق العام يعمل — **18/18 ناجحة**.

## 6. نظام الشهادات

لم يُمسّ منطق الاستحقاق أو الإصدار أو الإشعارات أو التحقق. أُعيد تشغيل اختبارات الشهادات كاملة (18 اختبار استحقاق + 50 اختبار شهادات/QR/E2E backend) بعد التغيير ونجحت كلها.

**ملاحظة:** اختصار «شهاداتي المعتمدة» داخل قسم حساب الطالب في درج الموبايل بقي ظاهرًا للطالب لأنه يقود إلى خدمته الخاصة `/user/certificates` (تسجيل الاسم الإنجليزي واستبيان التقييم). عنصر القائمة الرئيسية بنفس الاسم أصبح إداريًا فقط.
