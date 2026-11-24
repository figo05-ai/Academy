"use client";

import { useEffect, useState, Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface SessionItem {
  id: number;
  order_number: number;
  category_name?: string;
  title: string;
  description?: string;
  drive_link?: string | null;
  facebook_group_link?: string | null;
  is_completed?: boolean;
}

interface CourseDetails {
  uuid: string;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
  is_enrolled: boolean;
  sessions_count: number;
  sessions: SessionItem[];
}

function CourseContent() {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("id") || "";
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const targetId = courseId || "1";
        const res = await apiRequest<{ success: boolean; course: CourseDetails }>(`/v1/courses/${targetId}/content`);
        if (res.ok && res.data?.course) {
          setCourse(res.data.course);
        } else {
          setErrorMsg(res.message || "تعذر تحميل تفاصيل الدورة.");
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "تعذر تحميل تفاصيل الدورة.");
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [courseId]);

  if (loading) {
    return (
      <div className="py-5 text-center">
        <div className="spinner-border text-success" role="status"></div>
        <p className="mt-3 text-muted small">جاري تحميل محتوى الدورة والمحاضرات...</p>
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className="py-5 text-center text-muted">
        <i className="fa-solid fa-circle-exclamation text-danger fs-1 mb-3"></i>
        <h4>{errorMsg || "لم يتم العثور على الدورة التدريبية."}</h4>
        <Link href="/course-list" className="btn btn-outline-success mt-3 rounded-pill px-4">
          العودة لدليل الدورات
        </Link>
      </div>
    );
  }

  return (
    <>
      <Breadcrumb
        title={course.title}
        items={[
          { label: "الدورات التدريبية", href: "/course-list" },
          { label: course.title },
        ]}
      />

      <section className="section_padding py-5" style={{ backgroundColor: "var(--bg-page)", minHeight: "80vh" }}>
        <div className="container">
          <div className="row g-4">
            {/* Main Content (Left in RTL = Right) */}
            <div className="col-lg-8">
              {/* Course Hero Image */}
              <div
                className="course_detail_img mb-4 overflow-hidden shadow-sm rounded-4 position-relative bg-dark"
                style={{ maxHeight: "420px" }}
              >
                <img
                  src={course.image_url || "/img/Course_Images.jpg"}
                  alt={course.title}
                  className="w-100 h-100 object-fit-cover"
                  style={{ maxHeight: "420px", display: "block" }}
                />
              </div>

              {/* Course Description */}
              <div
                className="card border-0 shadow-sm p-4 rounded-4 mb-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
              >
                <h3 className="fw-black mb-3" style={{ color: "var(--brand-primary)" }}>
                  نظرة عامة على الدورة
                </h3>
                <div className="text-muted leading-relaxed" style={{ whiteSpace: "pre-line", lineHeight: "1.8" }}>
                  {course.description}
                </div>
              </div>

              {/* Course Sessions / Lectures List */}
              <div
                className="card border-0 shadow-sm p-4 rounded-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
              >
                <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                  <div>
                    <h4 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-play-circle text-success me-2"></i> المحاضرات والجلسات المسجلة
                    </h4>
                    <p className="text-muted small mb-0">المحتوى التعليمي والمواد المسجلة للدورة</p>
                  </div>
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill fw-bold">
                    {course.sessions.length} محاضرات
                  </span>
                </div>

                <div className="space-y-3 d-flex flex-column gap-2">
                  {course.sessions.map((session, idx) => (
                    <div
                      key={session.id}
                      className="p-3 rounded-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 transition-all"
                      style={{
                        backgroundColor: session.is_completed ? "rgba(16, 185, 129, 0.05)" : "var(--bg-page)",
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="d-flex align-items-center justify-content-center rounded-circle"
                          style={{
                            width: "38px",
                            height: "38px",
                            backgroundColor: session.is_completed ? "#10b981" : "var(--bg-alt)",
                            color: session.is_completed ? "#ffffff" : "var(--brand-action)",
                            fontSize: "14px",
                            fontWeight: "bold",
                            flexShrink: 0,
                          }}
                        >
                          {session.is_completed ? <i className="fa-solid fa-check"></i> : idx + 1}
                        </div>
                        <div>
                          <div className="fw-bold text-dark">{session.title}</div>
                          <span className="text-muted small">{session.category_name || "محاضرة مسجلة"}</span>
                        </div>
                      </div>

                      <div>
                        {course.is_enrolled && session.drive_link ? (
                          <a
                            href={session.drive_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-success rounded-pill px-3 py-1.5 fw-bold d-inline-flex align-items-center gap-1 shadow-sm"
                          >
                            <i className="fa-brands fa-google-drive me-1"></i>
                            <span>مشاهدة المحاضرة</span>
                            <i className="fa-solid fa-arrow-up-right-from-square fs-xs ms-1"></i>
                          </a>
                        ) : course.is_enrolled ? (
                          <span className="badge bg-light text-muted border px-3 py-1.5 rounded-pill small">
                            متاحة في مواعيد البث
                          </span>
                        ) : (
                          <span className="badge bg-light text-muted border px-3 py-1.5 rounded-pill small">
                            <i className="fa-solid fa-lock me-1"></i> للمشتركين فقط
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar / Enrollment Info */}
            <div className="col-lg-4">
              <div
                className="card p-4 shadow-sm border-0 rounded-4 sticky-top"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", top: "100px" }}
              >
                <div className="d-flex justify-content-between align-items-baseline mb-3">
                  <h2 className="fw-black mb-0" style={{ color: "var(--brand-action)" }}>
                    {course.price > 0 ? `${course.price} ج.م` : "مجاناً"}
                  </h2>
                  {course.is_enrolled && (
                    <span className="badge bg-success text-white px-2.5 py-1.5 rounded-pill small fw-bold">
                      <i className="fa-solid fa-circle-check me-1"></i> أنت مشترك بالفعل
                    </span>
                  )}
                </div>

                {course.is_enrolled ? (
                  <Link href="/user/dashboard" className="btn_1 w-100 text-center py-2.5 fw-bold mb-3">
                    <i className="fa-solid fa-table-columns me-2"></i> الانتقال للوحة المتابعة
                  </Link>
                ) : user ? (
                  <Link href="/contact" className="btn_1 w-100 text-center py-2.5 fw-bold mb-3">
                    طلب الاشتراك في الدورة
                  </Link>
                ) : (
                  <Link href="/signin?redirect=/course-list" className="btn_1 w-100 text-center py-2.5 fw-bold mb-3">
                    تسجيل الدخول للاشتراك
                  </Link>
                )}

                <hr className="my-3 opacity-25" />

                <h5 className="fw-bold mb-3" style={{ color: "var(--brand-primary)" }}>
                  مميزات هذا البرنامج:
                </h5>
                <ul className="list-unstyled text-muted space-y-2 mb-0" style={{ lineHeight: "2.2" }}>
                  <li>
                    <i className="fa-solid fa-video text-success me-2"></i> {course.sessions_count} محاضرات وتطبيقات عملية
                  </li>
                  <li>
                    <i className="fa-brands fa-google-drive text-success me-2"></i> ملفات عمل وتطبيقات ومكتبات قابلة للتحميل
                  </li>
                  <li>
                    <i className="fa-solid fa-graduation-cap text-success me-2"></i> مشروع تخرج وتقييم معتمد
                  </li>
                  <li>
                    <i className="fa-solid fa-certificate text-success me-2"></i> شهادة إتمام معتمدة بكود QR للتحقق
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function SingleCoursePage() {
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Suspense
        fallback={
          <div className="py-5 text-center">
            <div className="spinner-border text-success" role="status"></div>
            <p className="mt-3 text-muted small">جاري التحميل...</p>
          </div>
        }
      >
        <CourseContent />
      </Suspense>
      <Footer />
    </main>
  );
}
