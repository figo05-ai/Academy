"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { featuredCourses } from "@/data/featuredCourses";

interface RealCourse {
  uuid: string;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
  sessions_count: number;
  rounds_count: number;
  active_rounds_count: number;
  is_enrolled: boolean;
  created_at: string;
}

export default function CourseListPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<RealCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "enrolled" | "available">("all");

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiRequest<{ success: boolean; data: RealCourse[] }>("/v1/courses");
        if (res.ok && Array.isArray(res.data?.data)) {
          setCourses(res.data.data);
        } else if (res.ok && Array.isArray(res.data)) {
          setCourses(res.data as unknown as RealCourse[]);
        } else {
          setErrorMsg(res.message || "تعذر تحميل قائمة الدورات التدريبية.");
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "تعذر الاتصال بالخادم."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchSearch) return false;

      if (filterType === "enrolled") return c.is_enrolled;
      if (filterType === "available") return !c.is_enrolled;
      return true;
    });
  }, [courses, searchQuery, filterType]);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb
        title="دليل الدورات والبرامج التدريبية"
        items={[{ label: "الرئيسية", href: "/" }, { label: "الدورات المتاحة" }]}
      />

      <section className="section_padding py-5" style={{ backgroundColor: "var(--bg-page)", minHeight: "80vh" }}>
        <div className="container">
          {/* Section Header */}
          <div className="text-center mb-5">
            <span
              className="badge px-3 py-2 rounded-pill mb-2 fw-semibold"
              style={{ backgroundColor: "rgba(34, 197, 94, 0.12)", color: "#16a34a" }}
            >
              الكتالوج المعتمد للأكاديمية
            </span>
            <h2 className="fw-bold mb-2">الدورات التدريبية المعتمدة</h2>
            <p className="text-muted mx-auto" style={{ maxWidth: "600px" }}>
              استكشف الدورات الهندسية والبرامج المسجلة والتطبيقية في تصميم اللآندسكيب والمكتب الفني.
            </p>
          </div>

          {/* Search and Filters Bar */}
          <div className="row g-3 justify-content-between align-items-center mb-5 bg-white p-3 rounded-4 shadow-sm border">
            <div className="col-md-6 col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-transparent border-0 text-muted">
                  <i className="fa-solid fa-magnifying-glass"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-0 shadow-none ps-0"
                  placeholder="ابحث باسم الدورة أو المحتوى..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="btn btn-link text-muted"
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="مسح البحث"
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                )}
              </div>
            </div>

            <div className="col-md-6 col-lg-4 d-flex justify-content-md-end gap-2">
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${filterType === "all" ? "btn-success" : "btn-light"}`}
                onClick={() => setFilterType("all")}
              >
                الكل ({courses.length})
              </button>
              {user && (
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${filterType === "enrolled" ? "btn-success" : "btn-light"}`}
                  onClick={() => setFilterType("enrolled")}
                >
                  دوراتي ({courses.filter((c) => c.is_enrolled).length})
                </button>
              )}
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${filterType === "available" ? "btn-success" : "btn-light"}`}
                onClick={() => setFilterType("available")}
              >
                المتاحة للتسجيل
              </button>
            </div>
          </div>

          {/* Real Courses Display */}
          {loading ? (
            <div className="py-5 text-center">
              <div className="spinner-border text-success" role="status"></div>
              <p className="mt-3 text-muted">جاري تحميل الدورات التدريبية المعتمدة...</p>
            </div>
          ) : errorMsg ? (
            <div className="alert alert-danger text-center p-4 rounded-4" role="alert">
              <i className="fa-solid fa-circle-exclamation fs-3 mb-2 d-block"></i>
              <p className="mb-0">{errorMsg}</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="text-center py-5 bg-white rounded-4 border p-5">
              <i className="fa-solid fa-graduation-cap text-muted fs-1 mb-3"></i>
              <h4>لا توجد دورات تطابق معايير البحث</h4>
              <p className="text-muted">جرب البحث بكلمات أخرى أو اختر تصفية مختلفة.</p>
              <button
                type="button"
                className="btn btn-outline-success rounded-pill px-4"
                onClick={() => {
                  setSearchQuery("");
                  setFilterType("all");
                }}
              >
                إعادة ضبط البحث
              </button>
            </div>
          ) : (
            <div className="row g-4 mb-5">
              {filteredCourses.map((course) => (
                <div key={course.uuid} className="col-lg-4 col-md-6 d-flex">
                  <div className="card w-100 border-0 shadow-sm rounded-4 overflow-hidden d-flex flex-column transition-hover">
                    {/* Course Thumbnail */}
                    <div className="position-relative" style={{ height: "220px", backgroundColor: "#0f172a" }}>
                      <Image
                        src={course.image_url || "/images/courses/autocad.webp"}
                        alt={course.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-fit-cover"
                        unoptimized={Boolean(course.image_url)}
                      />
                      <div className="position-absolute top-0 end-0 m-3 d-flex gap-2">
                        {course.is_enrolled && (
                          <span className="badge bg-success shadow-sm rounded-pill px-3 py-2">
                            <i className="fa-solid fa-circle-check me-1"></i> مشترك
                          </span>
                        )}
                        <span className="badge bg-dark bg-opacity-75 shadow-sm rounded-pill px-3 py-2">
                          {course.sessions_count} محاضرة
                        </span>
                      </div>
                    </div>

                    {/* Course Body */}
                    <div className="card-body p-4 d-flex flex-column flex-grow-1">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="badge rounded-pill bg-light text-success border px-2 py-1 small">
                          دورة تدريبية معتمدة
                        </span>
                        <span className="fw-bold fs-5 text-success">
                          {course.price > 0 ? `${course.price.toLocaleString("ar-EG")} ج.م` : "مجاناً"}
                        </span>
                      </div>

                      <h4 className="fw-bold mb-2">
                        <Link
                          href={`/single-course?id=${course.uuid}`}
                          className="text-dark text-decoration-none hover-success"
                        >
                          {course.title}
                        </Link>
                      </h4>

                      <p
                        className="text-muted small flex-grow-1 mb-4"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {course.description || "دورة تدريبية متخصصة من أكاديمية المكتب الفني لأعمال اللآندسكيب."}
                      </p>

                      <div className="d-flex align-items-center justify-content-between pt-3 border-top mt-auto">
                        <div className="small text-muted">
                          <i className="fa-regular fa-clock me-1"></i>
                          {course.active_rounds_count > 0 ? "دورة نشطة حالياً" : "تسجيل مستمر"}
                        </div>
                        <Link
                          href={`/single-course?id=${course.uuid}`}
                          className="btn btn-success rounded-pill px-4 btn-sm fw-semibold"
                        >
                          {course.is_enrolled ? "متابعة الدورة" : "عرض التفاصيل"}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Approved Diploma Programs from the Brochure */}
          <div className="mt-5 pt-4 border-top">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <span className="badge bg-secondary-subtle text-secondary px-3 py-2 rounded-pill mb-2">
                  خطة الأكاديمية والكتالوج الرسمي
                </span>
                <h3 className="fw-bold mb-1">دبلومات وبرامج التدريب المهني</h3>
                <p className="text-muted small mb-0">
                  برامج ودبلومات تصميم اللآندسكيب وشبكات الري المعتمدة في الكتالوج التعريفي
                </p>
              </div>
              <Link href="/training" className="btn btn-outline-dark rounded-pill px-4 btn-sm">
                استعراض صفحة التدريب الشاملة
              </Link>
            </div>

            <div className="row g-4">
              {featuredCourses.slice(0, 3).map((prog) => {
                const liveTod =
                  prog.id === "technical-office-diploma"
                    ? courses.find((course) =>
                        course.title.includes("دبلومة المكتب الفني")
                      )
                    : undefined;
                const programImage = liveTod?.image_url || prog.image;
                const usesLiveImage = Boolean(liveTod?.image_url);

                return (
                <div key={prog.id} className="col-lg-4 col-md-6 d-flex">
                  <div className="card w-100 border rounded-4 overflow-hidden bg-white shadow-sm d-flex flex-column">
                    <div className="position-relative" style={{ height: "180px", backgroundColor: "#1e293b" }}>
                      <Image
                        src={programImage}
                        alt={prog.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-fit-cover opacity-90"
                        unoptimized={usesLiveImage}
                      />
                      <span className="position-absolute top-0 end-0 m-3 badge bg-dark bg-opacity-75 rounded-pill">
                        {prog.category}
                      </span>
                    </div>
                    <div className="card-body p-4 d-flex flex-column flex-grow-1">
                      <h5 className="fw-bold mb-1">{prog.title}</h5>
                      <span className="text-muted small mb-3 d-block" dir="ltr">
                        {prog.titleEn}
                      </span>
                      <p className="text-muted small flex-grow-1 mb-4">{prog.description}</p>
                      <Link href="/training" className="btn btn-light rounded-pill w-100 btn-sm text-center">
                        تفاصيل الخطة الدراسية
                      </Link>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
