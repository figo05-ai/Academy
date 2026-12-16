"use client";

import { useEffect, useState, Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { teamData } from "@/data/instructors";
import { trainingPageData } from "@/data/training";
import { getTraineeWorkForProgram } from "@/data/traineeWork";
import TraineeWorkShowcase from "@/components/training/TraineeWorkShowcase";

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

interface CourseInstructor {
  uuid: string;
  slug: string;
  name: string;
  title?: string | null;
}

interface CourseTopic {
  id?: number;
  title: string;
  description?: string | null;
}

interface RelatedCourse {
  uuid: string;
  title: string;
  price: number;
  image_url: string | null;
  delivery_mode?: string | null;
}

interface CourseDetails {
  uuid: string;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
  training_program?: string | null;
  delivery_mode?: string | null;
  has_digital_content?: boolean;
  instructors?: CourseInstructor[];
  topics?: CourseTopic[];
  related_courses?: RelatedCourse[];
  is_enrolled: boolean;
  sessions_count: number;
  sessions: SessionItem[];
}

// Older static homepage cards used local-development UUIDs. Keep those
// bookmarks usable by routing them to the matching stable pathway page when
// the requested course UUID no longer exists.
const LEGACY_COURSE_ROUTES: Record<string, string> = {
  "b806ac83-fbea-4bc6-a936-4d6b1545a30f": "/training/technical-office",
  "ff718322-608c-435e-a050-2a49c1912712": "/training/landscape",
  "dbdb3b82-596c-4873-a203-5e4afc24c964": "/training/irrigation",
  "ace32a20-3171-4629-a5a0-27b89300d5bd": "/training/irrigation",
};

const DELIVERY_LABELS: Record<string, string> = {
  live: "أونلاين مباشر + تسجيلات المحاضرات",
  offline: "حضوري",
  recorded: "تسجيلات المحاضرات",
  hybrid: "أونلاين مباشر + تسجيلات المحاضرات",
};

const TOPIC_MARKERS = ["محاور الدبلومة الثمانية:", "المحاور الرئيسية:", "محاور الباقة:"];

/** Split the stored description into the overview and its authored topics. */
function parseCourseContent(description: string): { intro: string; topics: string[] } {
  for (const marker of TOPIC_MARKERS) {
    const index = description.indexOf(marker);
    if (index !== -1) {
      const intro = description.slice(0, index).trim();
      const topics = description
        .slice(index + marker.length)
        .split("\n")
        .map((line) => line.replace(/^[•\-]\s*/, "").trim())
        .filter(Boolean);
      return { intro, topics };
    }
  }
  return { intro: description.trim(), topics: [] };
}

function CourseContent() {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("id") || "";
  const router = useRouter();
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
          const legacyDestination = LEGACY_COURSE_ROUTES[targetId];
          if (legacyDestination && (res.status === 404 || !res.data?.course)) {
            router.replace(legacyDestination);
            return;
          }
          setErrorMsg(res.message || "تعذر تحميل تفاصيل الدورة.");
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "تعذر تحميل تفاصيل الدورة.");
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [courseId, router]);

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

  const parsedContent = parseCourseContent(course.description);
  const displayTopics: CourseTopic[] =
    course.topics && course.topics.length > 0
      ? course.topics
      : parsedContent.topics.map((title) => ({ title }));

  const programInfo =
    course.training_program === "landscape_design"
      ? {
          eyebrow: trainingPageData.landscapeCourses.eyebrow,
          title: trainingPageData.landscapeCourses.heading,
          text: trainingPageData.landscapeCourses.overview,
        }
      : course.training_program === "technical_office_diploma"
        ? {
            eyebrow: trainingPageData.technicalOfficeDiploma.eyebrow,
            title: trainingPageData.technicalOfficeDiploma.heading,
            text: trainingPageData.technicalOfficeDiploma.overview,
          }
        : course.training_program === "irrigation"
          ? {
              eyebrow: trainingPageData.irrigationDiploma.eyebrow,
              title: trainingPageData.irrigationDiploma.heading,
              text: trainingPageData.irrigationDiploma.overview,
            }
          : null;

  const instructorProfiles = (course.instructors ?? []).map((instructor) => {
    const profile = teamData.find((member) => member.slug === instructor.slug);
    return {
      ...instructor,
      name: profile?.name || instructor.name,
      role: profile?.role || instructor.title || "محاضر بالأكاديمية",
      image: profile?.image || null,
      bio: profile?.bio || null,
    };
  });

  const traineeWork = getTraineeWorkForProgram(course.training_program);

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
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {course.delivery_mode && DELIVERY_LABELS[course.delivery_mode] && (
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill fw-bold">
                      <i className="fa-solid fa-video me-1" aria-hidden="true" />
                      {DELIVERY_LABELS[course.delivery_mode]}
                    </span>
                  )}
                  {course.has_digital_content && (
                    <span className="badge bg-light text-dark border px-3 py-2 rounded-pill fw-bold">
                      <i className="fa-solid fa-folder-open me-1" aria-hidden="true" />
                      محتوى رقمي
                    </span>
                  )}
                  {(course.instructors ?? []).map((instructor) => (
                    <Link
                      key={instructor.uuid}
                      href={`/instructors/${instructor.slug}`}
                      className="badge bg-light text-dark border px-3 py-2 rounded-pill fw-bold text-decoration-none"
                    >
                      <i className="fa-solid fa-chalkboard-user me-1 text-success" aria-hidden="true" />
                      {instructor.name}
                    </Link>
                  ))}
                </div>
                <div className="text-muted leading-relaxed" style={{ whiteSpace: "pre-line", lineHeight: "1.8" }}>
                  {parsedContent.intro}
                </div>
              </div>

              {programInfo && (
                <div
                  className="card border-0 shadow-sm p-4 rounded-4 mb-4"
                  style={{ backgroundColor: "#F8FAF9", border: "1px solid var(--border-color)" }}
                >
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill fw-bold mb-3 align-self-start">
                    {programInfo.eyebrow}
                  </span>
                  <h4 className="fw-black mb-2" style={{ color: "var(--brand-primary)" }}>
                    عن برنامج: {programInfo.title}
                  </h4>
                  <p className="text-muted mb-0" style={{ lineHeight: 1.9 }}>
                    {programInfo.text}
                  </p>
                </div>
              )}

              {/* Authored course topics */}
              {displayTopics.length > 0 && (
                <div
                  className="card border-0 shadow-sm p-4 rounded-4 mb-4"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
                >
                  <h4 className="fw-black mb-3" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-list-check text-success me-2" aria-hidden="true" />
                    محاور الكورس
                  </h4>
                  <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                    {displayTopics.map((topic, index) => (
                      <li key={topic.id ?? index} className="d-flex align-items-start gap-2 text-muted" style={{ lineHeight: 1.8 }}>
                        <i className="fa-solid fa-circle-check text-success mt-1" aria-hidden="true" />
                        <span>
                          <strong className="text-dark d-block">{topic.title}</strong>
                          {topic.description && (
                            <span className="small d-block mt-1" style={{ lineHeight: 1.7 }}>
                              {topic.description}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {instructorProfiles.length > 0 && (
                <div
                  className="card border-0 shadow-sm p-4 rounded-4 mb-4"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
                >
                  <h4 className="fw-black mb-3" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-chalkboard-user text-success me-2" aria-hidden="true" />
                    المدربون
                  </h4>
                  <div className="row g-3">
                    {instructorProfiles.map((instructor) => (
                      <div className="col-md-6" key={instructor.uuid}>
                        <div className="d-flex gap-3 p-3 rounded-3 h-100" style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)" }}>
                          {instructor.image ? (
                            <img
                              src={instructor.image}
                              alt={instructor.name}
                              width={84}
                              height={84}
                              className="rounded-circle flex-shrink-0 object-fit-cover"
                              style={{ width: 84, height: 84 }}
                            />
                          ) : (
                            <div className="rounded-circle flex-shrink-0 d-flex align-items-center justify-content-center" style={{ width: 84, height: 84, backgroundColor: "var(--bg-alt)" }}>
                              <i className="fa-solid fa-user text-success fs-3" aria-hidden="true" />
                            </div>
                          )}
                          <div>
                            <h5 className="fw-bold mb-1" style={{ fontSize: "1rem", color: "var(--brand-primary)" }}>
                              {instructor.name}
                            </h5>
                            <span className="text-muted small d-block mb-2">{instructor.role}</span>
                            {instructor.bio && (
                              <p className="text-muted small mb-2" style={{ lineHeight: 1.7, whiteSpace: "pre-line" }}>
                                {instructor.bio}
                              </p>
                            )}
                            <Link href={`/instructors/${instructor.slug}`} className="small fw-bold text-success text-decoration-none">
                              الملف التعريفي <i className="fa-solid fa-arrow-left ms-1" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Course Sessions / Lectures List — only when real sessions exist */}
              {course.sessions.length > 0 && (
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
              )}

              {course.related_courses && course.related_courses.length > 0 && (
                <div className="mt-5">
                  <h4 className="fw-black mb-3" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-layer-group text-success me-2" aria-hidden="true" />
                    كورسات أخرى في نفس البرنامج
                  </h4>
                  <div className="row g-3">
                    {course.related_courses.map((related) => (
                      <div className="col-12 col-md-4" key={related.uuid}>
                        <Link
                          href={`/single-course?id=${related.uuid}`}
                          className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden text-decoration-none"
                          style={{ border: "1px solid var(--border-color)" }}
                        >
                          {related.image_url && (
                            <img
                              src={related.image_url}
                              alt={related.title}
                              style={{ width: "100%", height: "150px", objectFit: "cover", display: "block" }}
                            />
                          )}
                          <div className="p-3 d-flex flex-column justify-content-between flex-grow-1">
                            <h5 className="fw-bold mb-2" style={{ fontSize: "0.95rem", color: "var(--brand-primary)" }}>
                              {related.title}
                            </h5>
                            <div className="d-flex justify-content-between align-items-center small text-muted pt-2 border-top">
                              <span className="fw-bold" style={{ color: "var(--brand-action)" }}>
                                {related.price > 0 ? `${related.price} ج.م` : ""}
                              </span>
                              <span className="text-success fw-bold">التفاصيل</span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar / Enrollment Info */}
            <div className="col-lg-4">
              <div
                className="card p-4 shadow-sm border-0 rounded-4 sticky-top"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", top: "100px" }}
              >
                <div className="d-flex justify-content-between align-items-baseline mb-3">
                  {course.price > 0 && (
                    <h2 className="fw-black mb-0" style={{ color: "var(--brand-action)" }}>
                      {course.price} ج.م
                    </h2>
                  )}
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
                  {course.sessions_count > 0 && (
                    <li>
                      <i className="fa-solid fa-video text-success me-2"></i> {course.sessions_count} محاضرات وتطبيقات عملية
                    </li>
                  )}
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

      {traineeWork && (
        <TraineeWorkShowcase
          id="trainee-work-course"
          heading={`${traineeWork.meta.courseHeadingPrefix} ${course.title}`}
          subtitle={`نماذج حقيقية من مشاريع وأعمال متدربينا في ${course.title}.`}
          rows={traineeWork.gallery.rows}
        />
      )}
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
