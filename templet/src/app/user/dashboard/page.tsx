"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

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

  const loadDashboard = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await apiRequest<DashboardData>("/v1/student/dashboard");
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      if (res.status === 401) {
        router.push("/signin?redirect=/user/dashboard");
        return;
      }
      setErrorMsg(res.message || "تعذر تحميل بيانات لوحة المتابعة.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/user/dashboard");
      } else {
        loadDashboard();
      }
    }
  }, [user, authLoading]);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل لوحة متابعة الطالب...</p>
            </div>
          ) : errorMsg && !data ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-triangle-exclamation text-danger fs-1 mb-3"></i>
              <h4 className="fw-bold text-danger mb-2">تعذر الوصول للوحة المتابعة</h4>
              <p className="text-muted small mb-4">{errorMsg}</p>
              <Link href="/signin" className="btn_1 mx-auto">
                تسجيل الدخول
              </Link>
            </div>
          ) : data ? (
            <div className="space-y-4">
              {/* Hero Banner Card */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "24px",
                }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                      style={{
                        backgroundColor: "var(--bg-alt)",
                        color: "var(--brand-action)",
                        fontSize: "12px",
                        border: "1px solid var(--accent-mint)",
                      }}
                    >
                      <span className="rounded-circle bg-success" style={{ width: "8px", height: "8px" }}></span>
                      المكتب الفني لأعمال اللاندسكيب • لوحة الطالب
                    </span>

                    <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "2rem" }}>
                      لوحة المتابعة الأكاديمية
                    </h1>
                    <p className="text-muted small mb-0">
                      مرحباً بك، <strong style={{ color: "var(--brand-primary)" }}>{data.student.name}</strong>. تابع دفعاتك التدريبية، مواعيد المحاضرات، وتراخيص الأدوات.
                    </p>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Link href="/user/certificates" className="btn btn-outline-success rounded-pill px-4 py-2 small fw-bold">
                      <i className="fa-solid fa-award me-1"></i> شهاداتي المعتمدة
                    </Link>
                    <Link href="/training#programs" className="btn btn-outline-secondary rounded-pill px-4 py-2 small fw-bold">
                      <i className="fa-solid fa-compass me-1"></i> استكشف المزيد
                    </Link>
                  </div>
                </div>
              </div>

              {/* Stats 3-Column Grid */}
              <div className="row g-3 mb-5">
                <div className="col-md-4">
                  <div
                    className="card border-0 shadow-sm p-4 rounded-4 d-flex flex-row align-items-center justify-content-between"
                    style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
                  >
                    <div>
                      <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>
                        {data.stats.active_courses_count}
                      </div>
                      <div className="text-muted small fw-bold">كورس مفعل بالحساب</div>
                    </div>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{ width: "48px", height: "48px", backgroundColor: "var(--bg-alt)", color: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-book-open fs-5"></i>
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div
                    className="card border-0 shadow-sm p-4 rounded-4 d-flex flex-row align-items-center justify-content-between"
                    style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
                  >
                    <div>
                      <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>
                        {data.stats.enrolled_rounds_count}
                      </div>
                      <div className="text-muted small fw-bold">دفعة مسجل بها</div>
                    </div>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{ width: "48px", height: "48px", backgroundColor: "var(--bg-alt)", color: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-graduation-cap fs-5"></i>
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div
                    className="card border-0 shadow-sm p-4 rounded-4 d-flex flex-row align-items-center justify-content-between"
                    style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
                  >
                    <div>
                      <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>
                        {data.stats.overall_progress_percentage}%
                      </div>
                      <div className="text-muted small fw-bold">مستوى الإنجاز العام</div>
                    </div>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{ width: "48px", height: "48px", backgroundColor: "var(--bg-alt)", color: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-chart-line fs-5"></i>
                    </div>
                  </div>
                </div>
              </div>

              {/* Legacy Enrolled Courses Section */}
              {data.legacy_courses && data.legacy_courses.length > 0 && (
                <div className="mb-5">
                  <div className="d-flex align-items-center justify-content-between mb-4">
                    <h3 className="fw-black mb-0 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-graduation-cap text-success"></i>
                      دوراتي التدريبية المباشرة (الاشتراكات السابقة)
                    </h3>
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill fw-bold">
                      {data.legacy_courses.length} كورس مفعل
                    </span>
                  </div>

                  <div className="row g-4">
                    {data.legacy_courses.map((course) => (
                      <div className="col-lg-6" key={course.uuid}>
                        <div
                          className="card border-0 shadow-sm p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
                          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "20px" }}
                        >
                          <div>
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                              <div>
                                <span className="badge bg-success bg-opacity-10 text-success px-2.5 py-1 rounded-3 small fw-bold mb-2">
                                  اشتراك مفعل
                                </span>
                                <h4 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                                  {course.title}
                                </h4>
                                <p className="text-muted small line-clamp-2 mb-0" style={{ maxHeight: "3.6em", overflow: "hidden" }}>
                                  {course.description}
                                </p>
                              </div>
                            </div>

                            <div
                              className="p-3 rounded-3 mb-3 small d-flex justify-content-between align-items-center"
                              style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)" }}
                            >
                              <div>
                                <i className="fa-solid fa-film text-success me-1"></i>
                                المحاضرات: <strong style={{ color: "var(--brand-primary)" }}>{course.sessions_count} محاضرات</strong>
                              </div>
                              <div>
                                <i className="fa-solid fa-circle-check text-muted me-1"></i>
                                المنجز: <strong>{course.completed_sessions_count} / {course.sessions_count}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="pt-2">
                            <Link
                              href={`/single-course?id=${course.uuid}`}
                              className="btn_1 w-100 text-center py-2.5 fw-bold"
                              style={{ backgroundColor: "var(--brand-action)" }}
                            >
                              <i className="fa-solid fa-play me-2"></i> مشاهدة المحاضرات ومواد الدورة
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Enrolled Cohorts Section Header */}
              <div className="d-flex align-items-center justify-content-between mb-4">
                <h3 className="fw-black mb-0 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                  <i className="fa-solid fa-layer-group text-success"></i>
                  الدفعات التدريبية الملتحق بها
                </h3>
                <span className="badge bg-light text-muted border px-3 py-2 rounded-pill">
                  {data.round_enrollments.length} دفعة
                </span>
              </div>

              {/* Rounds List Grid */}
              <div className="row g-4">
                {data.round_enrollments.map((enrollment) => {
                  const round = enrollment.round;
                  const course = enrollment.course;
                  const isCancelled = enrollment.status === "cancelled";
                  const canAccessContent = !isCancelled && !round?.is_draft && !round?.is_archived;

                  return (
                    <div className="col-lg-6" key={enrollment.uuid}>
                      <div
                        className="card border-0 shadow-sm p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
                        style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "20px" }}
                      >
                        <div>
                          {/* Round Header & Status */}
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                            <div>
                              <span
                                className="badge px-2.5 py-1.5 rounded-3 fw-bold mb-2"
                                style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-primary)", border: "1px solid var(--border-color)" }}
                              >
                                الدفعة #{round?.round_number}
                              </span>
                              <h4 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                                {course?.title || "كورس تدريبي"}
                              </h4>
                              <p className="text-muted small mb-0">{round?.title}</p>
                            </div>

                            {/* Status Badge */}
                            <div>
                              {isCancelled ? (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1.5 rounded-pill">
                                  ملغي القيد
                                </span>
                              ) : round?.is_draft ? (
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning px-3 py-1.5 rounded-pill">
                                  <i className="fa-solid fa-clock me-1"></i> قيد التجهيز (مسودة)
                                </span>
                              ) : round?.is_active ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill">
                                  <span className="spinner-grow spinner-grow-sm me-1" role="status" style={{ width: "8px", height: "8px" }}></span>
                                  جارية الآن
                                </span>
                              ) : round?.is_closed ? (
                                <span className="badge bg-secondary-subtle text-secondary border px-3 py-1.5 rounded-pill">
                                  <i className="fa-solid fa-flag-checkered me-1"></i> مغلقة ومكتملة
                                </span>
                              ) : round?.is_archived ? (
                                <span className="badge bg-info-subtle text-info border px-3 py-1.5 rounded-pill">
                                  مؤرشفة
                                </span>
                              ) : null}
                            </div>
                          </div>

                          {/* Draft Round Notice (Corrected Wording) */}
                          {round?.is_draft && (
                            <div
                              className="p-3 rounded-3 mb-3 text-end"
                              style={{ backgroundColor: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: "12.5px" }}
                            >
                              <div className="fw-bold mb-1 d-flex align-items-center gap-1.5 text-amber-900">
                                <i className="fa-solid fa-circle-info text-warning"></i>
                                تسجيلك مؤكد بالدفعة (قيد التجهيز)
                              </div>
                              <div className="text-muted-dark leading-relaxed">
                                يتاح محتوى الدورة والدروس حصرياً فور التفعيل الإداري المعتمد للدفعة من قبل إدارة الأكاديمية (وليس تلقائياً بمجرد حلول تاريخ البدء).
                              </div>
                            </div>
                          )}

                          {/* Closed Round Notice */}
                          {round?.is_closed && (
                            <div className="p-3 rounded-3 mb-3 text-end bg-light border small text-muted">
                              <div className="fw-bold mb-1 text-dark">
                                <i className="fa-solid fa-flag-checkered me-1"></i> هذه الدفعة مكتملة
                              </div>
                              {round.project_requirement?.is_grace_period_active ? (
                                <div className="text-success fw-bold">
                                  فترة تسليم المشاريع لا تزال متاحة حتى نهاية فترة السماح: {round.project_requirement.grace_period_ends_at?.slice(0, 16)}
                                </div>
                              ) : (
                                <div>انتهت أنشطة ومحاضرات هذه الدفعة.</div>
                              )}
                            </div>
                          )}

                          {/* Dates & Schedule */}
                          <div
                            className="p-3 rounded-3 mb-3 small d-flex justify-content-between align-items-center"
                            style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)" }}
                          >
                            <div>
                              <i className="fa-regular fa-calendar-check text-success me-1"></i>
                              البداية: <strong style={{ color: "var(--brand-primary)" }}>{round?.start_date?.slice(0, 10)}</strong>
                            </div>
                            <div>
                              <i className="fa-regular fa-calendar-xmark text-danger me-1"></i>
                              النهاية: <strong style={{ color: "var(--brand-primary)" }}>{round?.end_date?.slice(0, 10)}</strong>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-3 d-flex flex-column gap-2">
                          {canAccessContent ? (
                            <Link
                              href={`/single-course?id=${course?.uuid}`}
                              className="btn_1 w-100 text-center py-2.5 fw-bold"
                              style={{ backgroundColor: "var(--brand-action)" }}
                            >
                              <i className="fa-solid fa-play me-2"></i> دخول محتوى الكورس والمحاضرات
                            </Link>
                          ) : round?.is_draft ? (
                            <button
                              disabled
                              className="btn btn-light border w-100 py-2.5 text-muted fw-bold small"
                              style={{ cursor: "not-allowed" }}
                            >
                              <i className="fa-solid fa-lock me-1"></i> المحتوى يفتح فور تفعيل الدفعة
                            </button>
                          ) : (
                            <button
                              disabled
                              className="btn btn-light border w-100 py-2.5 text-muted fw-bold small"
                              style={{ cursor: "not-allowed" }}
                            >
                              <i className="fa-solid fa-lock me-1"></i> غير متاح حالياً
                            </button>
                          )}

                          {round?.is_project_required && !isCancelled && (
                            <Link
                              href={`/user/rounds/${round.uuid}/project`}
                              className="btn btn-outline-success w-100 text-center py-2 fw-bold d-flex align-items-center justify-content-center gap-2"
                              style={{ borderColor: "var(--brand-action)", color: "var(--brand-action)" }}
                            >
                              <i className="fa-solid fa-graduation-cap"></i> مشروع التخرج
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <Footer />
    </main>
  );
}
