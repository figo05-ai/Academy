"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader, PageShell, LoadingState, ErrorState } from "@/components/ui/PagePrimitives";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return value.slice(0, 10);
}

function progressOf(completed: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}

function MetricTile({
  label,
  value,
  icon,
  progress,
}: {
  label: string;
  value: string | number;
  icon: string;
  progress?: number;
}) {
  return (
    <div className="student-stat">
      <span className="student-stat-icon" aria-hidden="true">
        <i className={`fa-solid ${icon}`} />
      </span>
      <div className="student-stat-body">
        <span className="student-stat-value">{value}</span>
        <span className="student-stat-label">{label}</span>
        {typeof progress === "number" && (
          <span className="student-stat-meter" aria-hidden="true">
            <span className="student-stat-meter-fill" style={{ width: `${progress}%` }} />
          </span>
        )}
      </div>
    </div>
  );
}

function SectionHeading({
  id,
  icon,
  title,
  description,
  count,
}: {
  id: string;
  icon: string;
  title: string;
  description: string;
  count: string;
}) {
  return (
    <header className="student-section-head">
      <div className="student-section-title-wrap">
        <span className="student-section-icon" aria-hidden="true">
          <i className={`fa-solid ${icon}`} />
        </span>
        <div>
          <h2 className="student-section-title" id={id}>
            {title}
          </h2>
          <p className="student-section-desc">{description}</p>
        </div>
      </div>
      <span className="student-section-count">{count}</span>
    </header>
  );
}

function CourseCard({ course }: { course: LegacyCourseItem }) {
  const pct = progressOf(course.completed_sessions_count, course.sessions_count);

  return (
    <article className="student-course-card">
      <div className="student-card-top">
        <span className="student-pill student-pill-success">
          <i className="fa-solid fa-circle-check" aria-hidden="true" /> اشتراك مفعل
        </span>
        <span className="student-course-fraction">
          {course.completed_sessions_count} / {course.sessions_count} محاضرة
        </span>
      </div>

      <h3 className="student-card-title">{course.title}</h3>
      {course.description ? <p className="student-card-subtitle">{course.description}</p> : null}

      <div className="student-progress">
        <div className="student-progress-head">
          <span>نسبة إنجاز المحاضرات</span>
          <strong>{pct}%</strong>
        </div>
        <div
          className="student-progress-track"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`نسبة إنجاز ${course.title}`}
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="student-progress-foot">
          <span>{course.completed_sessions_count} محاضرة مكتملة</span>
          <span>{course.sessions_count} محاضرة إجمالًا</span>
        </div>
      </div>

      <div className="student-card-actions">
        <Link href={`/single-course?id=${course.uuid}`} className="student-action student-action-primary">
          <i className="fa-solid fa-play" aria-hidden="true" /> مشاهدة المحاضرات ومواد الدورة
        </Link>
      </div>
    </article>
  );
}

function RoundCard({ enrollment }: { enrollment: RoundEnrollmentItem }) {
  const round = enrollment.round;
  const course = enrollment.course;
  const isCancelled = enrollment.status === "cancelled";
  const canAccessContent = !isCancelled && !round?.is_draft && !round?.is_archived;

  const statusBadge = (() => {
    if (isCancelled) {
      return (
        <span className="student-pill student-pill-danger">
          <i className="fa-solid fa-ban" aria-hidden="true" /> ملغي القيد
        </span>
      );
    }
    if (round?.is_draft) {
      return (
        <span className="student-pill student-pill-warning">
          <i className="fa-solid fa-clock" aria-hidden="true" /> قيد التجهيز (مسودة)
        </span>
      );
    }
    if (round?.is_active) {
      return (
        <span className="student-pill student-pill-success">
          <span className="student-live-dot" aria-hidden="true" /> جارية الآن
        </span>
      );
    }
    if (round?.is_closed) {
      return (
        <span className="student-pill student-pill-neutral">
          <i className="fa-solid fa-flag-checkered" aria-hidden="true" /> مغلقة ومكتملة
        </span>
      );
    }
    if (round?.is_archived) {
      return (
        <span className="student-pill student-pill-info">
          <i className="fa-solid fa-box-archive" aria-hidden="true" /> مؤرشفة
        </span>
      );
    }
    return null;
  })();

  return (
    <article className={`student-round-card${isCancelled ? " student-round-card-muted" : ""}`}>
      <div className="student-card-top">
        <span className="student-round-number">الدفعة #{round?.round_number ?? "—"}</span>
        {statusBadge}
      </div>

      <h3 className="student-card-title">{course?.title || "كورس تدريبي"}</h3>
      <p className="student-card-subtitle">{round?.title || "تفاصيل الدفعة التدريبية"}</p>

      {isCancelled && (
        <div className="student-note student-note-danger">
          <strong>
            <i className="fa-solid fa-circle-xmark" aria-hidden="true" /> تم إلغاء القيد في هذه الدفعة
          </strong>
          <span>
            {enrollment.cancellation_reason ||
              "للمزيد من التفاصيل، يرجى التواصل مع إدارة الأكاديمية."}
          </span>
        </div>
      )}

      {round?.is_draft && (
        <div className="student-note student-note-warning">
          <strong>
            <i className="fa-solid fa-circle-info" aria-hidden="true" /> تسجيلك مؤكد بالدفعة (قيد التجهيز)
          </strong>
          <span>
            يتاح محتوى الدورة والدروس حصريًا فور التفعيل الإداري المعتمد للدفعة من قبل إدارة
            الأكاديمية، وليس تلقائيًا بمجرد حلول تاريخ البدء.
          </span>
        </div>
      )}

      {round?.is_closed && (
        <div className="student-note">
          <strong>
            <i className="fa-solid fa-flag-checkered" aria-hidden="true" /> هذه الدفعة مكتملة
          </strong>
          {round.project_requirement?.is_grace_period_active ? (
            <span className="student-note-success">
              فترة تسليم المشاريع لا تزال متاحة حتى:{" "}
              {formatDate(round.project_requirement.grace_period_ends_at)}
            </span>
          ) : (
            <span>انتهت أنشطة ومحاضرات هذه الدفعة.</span>
          )}
        </div>
      )}

      <div className="student-round-meta">
        <div className="student-meta-item">
          <span className="student-meta-label">
            <i className="fa-regular fa-calendar-check" aria-hidden="true" /> تاريخ البداية
          </span>
          <span className="student-meta-value">{formatDate(round?.start_date)}</span>
        </div>
        <div className="student-meta-item">
          <span className="student-meta-label">
            <i className="fa-regular fa-calendar-xmark" aria-hidden="true" /> تاريخ النهاية
          </span>
          <span className="student-meta-value">{formatDate(round?.end_date)}</span>
        </div>
      </div>

      <div className="student-card-actions">
        {canAccessContent ? (
          <Link href={`/single-course?id=${course?.uuid}`} className="student-action student-action-primary">
            <i className="fa-solid fa-play" aria-hidden="true" /> دخول محتوى الكورس والمحاضرات
          </Link>
        ) : round?.is_draft ? (
          <button type="button" disabled className="student-action student-action-disabled">
            <i className="fa-solid fa-lock" aria-hidden="true" /> المحتوى يفتح فور تفعيل الدفعة
          </button>
        ) : (
          <button type="button" disabled className="student-action student-action-disabled">
            <i className="fa-solid fa-lock" aria-hidden="true" /> غير متاح حاليًا
          </button>
        )}

        {round?.is_project_required && !isCancelled && (
          <Link
            href={`/user/rounds/${round.uuid}/project`}
            className="student-action student-action-outline"
          >
            <i className="fa-solid fa-graduation-cap" aria-hidden="true" /> مشروع التخرج
          </Link>
        )}
      </div>
    </article>
  );
}

interface RoundEnrollmentItem {
  uuid: string;
  status: string;
  cancellation_reason?: string | null;
  enrolled_at?: string;
  course?: {
    uuid: string;
    title: string;
  };
  round?: {
    uuid: string;
    round_number: number;
    title: string;
    type: string;
    status: string;
    start_date?: string;
    end_date?: string;
    capacity: number;
    enrolled_count: number;
    is_draft: boolean;
    is_active: boolean;
    is_closed: boolean;
    is_archived: boolean;
    is_project_required?: boolean;
    project_requirement?: {
      title: string;
      grace_period_ends_at?: string;
      is_grace_period_active?: boolean;
    } | null;
  };
}

interface LegacyCourseItem {
  uuid: string;
  title: string;
  description?: string;
  image_url?: string | null;
  status: string;
  sessions_count: number;
  completed_sessions_count: number;
}

interface DashboardData {
  student: {
    uuid: string;
    name: string;
    email: string;
  };
  round_enrollments: RoundEnrollmentItem[];
  legacy_courses?: LegacyCourseItem[];
  stats: {
    enrolled_rounds_count: number;
    active_courses_count: number;
    overall_progress_percentage: number;
  };
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retryDashboard = () => {
    setLoading(true);
    setErrorMsg(null);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push("/signin?redirect=/user/dashboard");
      return;
    }

    let active = true;

    (async () => {
      const res = await apiRequest<DashboardData>("/v1/student/dashboard");
      if (!active) return;

      if (res.ok && res.data) {
        setData(res.data);
        setErrorMsg(null);
      } else if (res.status === 401) {
        router.push("/signin?redirect=/user/dashboard");
        return;
      } else {
        setErrorMsg(res.message || "تعذر تحميل بيانات لوحة المتابعة.");
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [user, authLoading, router, reloadKey]);

  const legacyCourses = data?.legacy_courses ?? [];
  const roundEnrollments = data?.round_enrollments ?? [];
  const legacySessions = legacyCourses.reduce(
    (totals, course) => ({
      completed: totals.completed + course.completed_sessions_count,
      total: totals.total + course.sessions_count,
    }),
    { completed: 0, total: 0 }
  );
  const computedProgress = progressOf(legacySessions.completed, legacySessions.total);
  const overallProgress =
    data && data.stats.overall_progress_percentage > 0
      ? data.stats.overall_progress_percentage
      : computedProgress;

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="student-dashboard-page">
        {loading ? (
          <div className="auth-card student-state-card">
            <LoadingState message="جارٍ تحميل لوحة متابعة الطالب..." />
          </div>
        ) : errorMsg && !data ? (
          <div className="auth-card">
            <ErrorState
              title="تعذر الوصول للوحة المتابعة"
              message={errorMsg}
              actionHref="/signin"
              actionLabel="تسجيل الدخول"
              onRetry={retryDashboard}
            />
          </div>
        ) : data ? (
          <div className="student-dashboard-content">
            <PageHeader
              eyebrow="المكتب الفني لأعمال اللاندسكيب • لوحة الطالب"
              eyebrowIcon="fa-solid fa-graduation-cap"
              title="لوحة المتابعة الأكاديمية"
              description={`مرحباً بك، ${data.student.name}. تابع دفعاتك التدريبية، مواعيد المحاضرات، وشهاداتك المعتمدة.`}
              meta={
                <>
                  <span className="student-hero-chip">
                    <i className="fa-regular fa-envelope" aria-hidden="true" /> {data.student.email}
                  </span>
                  <span className="student-hero-chip">
                    <i className="fa-solid fa-user-graduate" aria-hidden="true" /> حساب متدرب
                  </span>
                </>
              }
              actions={
                <>
                  <Link href="/user/profile" className="ui-btn ui-btn-secondary">
                    <i className="fa-solid fa-user-gear" aria-hidden="true" /> الملف الشخصي
                  </Link>
                  <Link href="/user/certificates" className="ui-btn ui-btn-primary">
                    <i className="fa-solid fa-award" aria-hidden="true" /> شهاداتي المعتمدة
                  </Link>
                  <Link href="/training#programs" className="ui-btn ui-btn-secondary">
                    <i className="fa-solid fa-compass" aria-hidden="true" /> استكشف المزيد
                  </Link>
                </>
              }
            />

            <section className="student-stats" aria-label="ملخص الأداء الأكاديمي">
              <MetricTile
                label="كورس مفعل بالحساب"
                value={data.stats.active_courses_count}
                icon="fa-book-open"
              />
              <MetricTile
                label="دفعة مسجل بها"
                value={data.stats.enrolled_rounds_count}
                icon="fa-graduation-cap"
              />
              <MetricTile
                label="مستوى الإنجاز العام"
                value={`${overallProgress}%`}
                icon="fa-chart-line"
                progress={overallProgress}
              />
            </section>

            <section className="student-section" aria-labelledby="student-rounds-title">
              <SectionHeading
                id="student-rounds-title"
                icon="fa-layer-group"
                title="الدفعات التدريبية الملتحق بها"
                description="تابع حالة دفعتك، مواعيدها، ومحتوى الكورس المرتبط بها."
                count={`${roundEnrollments.length} دفعة`}
              />

              {roundEnrollments.length === 0 ? (
                <div className="student-empty">
                  <span className="student-empty-icon" aria-hidden="true">
                    <i className="fa-solid fa-layer-group" />
                  </span>
                  <h3>لم تنضم إلى أي دفعة تدريبية بعد</h3>
                  <p>تصفح البرامج التدريبية المتاحة واختر الدفعة المناسبة لتبدأ رحلتك مع الأكاديمية.</p>
                  <Link href="/training#programs" className="ui-btn ui-btn-primary">
                    استكشف البرامج التدريبية
                  </Link>
                </div>
              ) : (
                <div className="student-cards-grid">
                  {roundEnrollments.map((enrollment) => (
                    <RoundCard key={enrollment.uuid} enrollment={enrollment} />
                  ))}
                </div>
              )}
            </section>

            <section className="student-section" aria-labelledby="student-courses-title">
              <SectionHeading
                id="student-courses-title"
                icon="fa-graduation-cap"
                title="دوراتي التدريبية المباشرة (الاشتراكات السابقة)"
                description="الاشتراكات المفعّلة في الكورسات المباشرة، مع نسبة إنجاز كل دورة."
                count={`${legacyCourses.length} كورس مفعل`}
              />

              {legacyCourses.length === 0 ? (
                <div className="student-empty">
                  <span className="student-empty-icon" aria-hidden="true">
                    <i className="fa-solid fa-book-open" />
                  </span>
                  <h3>لا توجد اشتراكات مباشرة سابقة</h3>
                  <p>عند تفعيل اشتراكك في أحد الكورسات المباشرة، ستظهر هنا مع نسبة إنجازك في محاضراته.</p>
                  <Link href="/training#programs" className="ui-btn ui-btn-secondary">
                    تصفح الكورسات المتاحة
                  </Link>
                </div>
              ) : (
                <div className="student-cards-grid">
                  {legacyCourses.map((course) => (
                    <CourseCard key={course.uuid} course={course} />
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </PageShell>

      <Footer />
    </main>
  );
}
