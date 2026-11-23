# Educat - Next.js Learning Course Template

تم إعادة بناء قالب **Educat** بالكامل باستخدام **Next.js (App Router)** و **TypeScript**، مع نقل جميع الأصول (الصور، الخطوط، وتنسيقات CSS الأصلية) وتنظيم الكود في مكونات React نظيفة وقابلة لإعادة الاستخدام.

---

## 🚀 المميزات الرئيسية

- **Next.js 16 (App Router)** مع دعم كامل لـ Server Components و Client Components.
- **TypeScript**: كود منظم مع Types كاملة للبيانات والـ Props.
- **فصل البيانات عن العرض**: توجد جميع بيانات الدورات، التصنيفات، المعلمين، والآراء داخل مجلد `src/data/` لسهولة التعديل عليها أو ربطها بـ API / Backend لاحقاً.
- **تفاعلية بدون jQuery**:
  - شريط علوي ذكي (Sticky Header) يثبت عند التمرير لأسفل.
  - قائمة جانبية للهواتف (Mobile Drawer) مع دروب داون فرعي سلس.
  - شريط آراء متحرك (Marquee) يعمل بسلاسة 60fps بـ CSS Animation نقي بدون مكتبات ثقيلة، ويتوقف مؤقتاً عند تمرير الماوس عليه (Pause on Hover).
  - شاشة تحميل متحركة (Preloader) مع شعار الكتاب المتحرك.
- **صفحات متعددة جاهزة**:
  - الصفحة الرئيسية (`/`)
  - صفحة التصنيفات (`/category`)
  - قائمة الدورات (`/course-list`)
  - تفاصيل الدورة (`/single-course`)
  - صفحة الاتصال (`/contact`)
  - إنشاء حساب (`/signup`)
  - تسجيل الدخول (`/signin`)

---

## 📁 هيكل المشروع (Project Structure)

```
templet/
├── public/
│   ├── bg/           # صور الخلفيات والبنرات
│   ├── css/          # ملفات التنسيق الأصلية (Bootstrap, FontAwesome, Themify, Style)
│   ├── img/          # صور الدورات، المعلمين، والشعارات
│   └── webfonts/     # خطوط أيقونات FontAwesome و Themify
├── src/
│   ├── app/
│   │   ├── layout.tsx         # القالب العام مع الخطوط وربط الـ Stylesheets
│   │   ├── page.tsx           # الصفحة الرئيسية مجمعة من المكونات
│   │   ├── globals.css        # التنسيقات العامة والـ Marquee Animation
│   │   ├── category/          # صفحة التصنيفات
│   │   ├── course-list/       # صفحة قائمة الكورسات
│   │   ├── single-course/     # صفحة كورس منفرد
│   │   ├── contact/           # صفحة اتصل بنا
│   │   ├── signup/            # صفحة التسجيل
│   │   └── signin/            # صفحة الدخول
│   ├── components/
│   │   ├── Preloader.tsx              # شاشة التحميل
│   │   ├── Header.tsx                 # النافبار والدرج الجانبي للهاتف
│   │   ├── HeroSection.tsx            # سيكشن الهيرو
│   │   ├── CategoriesSection.tsx      # سيكشن التصنيفات الـ 12
│   │   ├── BestSellingSection.tsx     # الكورسات الأكثر مبيعاً
│   │   ├── TestimonialsSection.tsx    # آراء الطلاب مع الـ Marquee
│   │   ├── RecentCoursesSection.tsx   # الكورسات المضافة حديثاً
│   │   ├── EarningStepsSection.tsx    # سيكشن كيفية التدريس والربح
│   │   ├── TopInstructorsSection.tsx  # سيكشن أفضل المدربين
│   │   ├── NewsletterSection.tsx      # نموذج النشرة البريدية التفاعلي
│   │   ├── Footer.tsx                 # الفوتر مع الإحصائيات وروابط التطبيقات
│   │   └── Breadcrumb.tsx             # مسار التنقل للصفحات الداخلية
│   └── data/
│       ├── navigation.ts      # روابط القائمة والدروب داون
│       ├── categories.tsx     # بيانات وأيقونات التصنيفات
│       ├── courses.ts         # بيانات الكورسات الأكثر مبيعاً والحديثة
│       ├── testimonials.ts    # بيانات آراء الطلاب
│       └── instructors.ts     # بيانات المدربين والروابط الاجتماعية
└── package.json
```

---

## 💻 طريقة التشغيل (Getting Started)

1. الدخول لمجلد المشروع:
```bash
cd /mnt/Felo/Projects/Academy/templet
```

2. تشغيل سيرفر التطوير (Development):
```bash
npm run dev
```
افتح المتصفح على: `http://localhost:3000`

3. بناء نسخة الإنتاج (Production Build):
```bash
npm run build
```

4. تشغيل نسخة الإنتاج:
```bash
npm run start
```
