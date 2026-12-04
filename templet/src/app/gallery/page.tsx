"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import Image from "next/image";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import GalleryLightbox from "@/components/gallery/GalleryLightbox";
import { toSameOriginMediaUrl } from "@/lib/media";

interface GalleryImage {
  uuid: string;
  view_url: string;
  width?: number;
  height?: number;
  is_cover: boolean;
  slot_type: string;
}

interface PublishedProject {
  uuid: string;
  project_title: string;
  student_name: string;
  course_title: string;
  round_number?: number;
  published_at?: string;
  cover_image?: {
    uuid: string;
    view_url: string;
    width?: number;
    height?: number;
  } | null;
  images: GalleryImage[];
}

interface GalleryMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  total_all: number;
  from: number | null;
  to: number | null;
}

const PAGE_SIZE = 10;

const EMPTY_META: GalleryMeta = {
  current_page: 1,
  last_page: 1,
  per_page: PAGE_SIZE,
  total: 0,
  total_all: 0,
  from: null,
  to: null,
};

export default function PublicGalleryPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<PublishedProject[]>([]);
  const [meta, setMeta] = useState<GalleryMeta>(EMPTY_META);
  const [availableCourses, setAvailableCourses] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [moderationSuccessMsg, setModerationSuccessMsg] = useState<string | null>(null);
  const [unpublishingUuid, setUnpublishingUuid] = useState<string | null>(null);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>("all");
  const [activeModalProject, setActiveModalProject] = useState<PublishedProject | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;

    const fetchGallery = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          per_page: String(PAGE_SIZE),
        });
        if (selectedCourseFilter !== "all") {
          params.set("course", selectedCourseFilter);
        }

        const res = await apiRequest(`/v1/gallery/projects?${params.toString()}`);
        if (cancelled) return;

        if (res.ok && res.data) {
          const raw: any = res.data;
          const list: PublishedProject[] = Array.isArray(raw) ? raw : (raw.data || []);
          const nextMeta: GalleryMeta = raw?.meta ?? {
            ...EMPTY_META,
            total: list.length,
            total_all: list.length,
            from: list.length ? 1 : null,
            to: list.length ? list.length : null,
          };
          setProjects(list);
          setMeta(nextMeta);
          setAvailableCourses(
            Array.isArray(raw?.filters?.courses)
              ? raw.filters.courses
              : Array.from(new Set(list.map((p) => p.course_title).filter(Boolean)))
          );
          // The API clamps an out-of-range page (e.g. after unpublishing the
          // last card); mirror that so the pagination controls stay correct.
          if (nextMeta.current_page !== page) {
            setPage(nextMeta.current_page);
          }
        } else {
          setErrorMsg(res.message || "فشل تحميل معرض المشاريع المعتمدة.");
        }
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err?.message || "فشل تحميل معرض المشاريع المعتمدة.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchGallery();
    return () => {
      cancelled = true;
    };
  }, [page, selectedCourseFilter, refreshKey]);

  const pageNumbers: Array<number | "ellipsis"> = [];
  for (let index = 1; index <= meta.last_page; index++) {
    if (index === 1 || index === meta.last_page || Math.abs(index - page) <= 1) {
      pageNumbers.push(index);
    } else if (pageNumbers[pageNumbers.length - 1] !== "ellipsis") {
      pageNumbers.push("ellipsis");
    }
  }

  const selectCourseFilter = (course: string) => {
    setSelectedCourseFilter(course);
    setPage(1);
  };

  const openLightbox = (project: PublishedProject) => {
    setActiveModalProject(project);
    setActiveImageIndex(0);
  };

  const closeLightbox = () => {
    setActiveModalProject(null);
  };

  const handleUnpublish = async (projectUuid: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("هل أنت متأكد من إلغاء نشر هذا المشروع من المعرض العام؟")) return;

    setUnpublishingUuid(projectUuid);
    setModerationSuccessMsg(null);
    try {
      const res = await apiRequest(`/v1/admin/submissions/${projectUuid}/toggle-publication`, {
        method: "POST",
        body: JSON.stringify({ is_published: false }),
      });

      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.uuid !== projectUuid));
        setModerationSuccessMsg("تم إلغاء نشر المشروع من المعرض العام بنجاح.");
        setRefreshKey((key) => key + 1);
        if (activeModalProject?.uuid === projectUuid) {
          closeLightbox();
        }
      } else {
        alert(res.message || "فشل إلغاء نشر المشروع.");
      }
    } catch (err: any) {
      alert(err?.message || "تعذر الاتصال بالخادم.");
    } finally {
      setUnpublishingUuid(null);
    }
  };

  return (
    <main className="main-wrapper" dir="rtl" style={{ backgroundColor: "var(--bg-page)", minHeight: "100vh" }}>
      <Header />

      {/* Hero Section */}
      <section className="py-5 text-center text-white position-relative" style={{ backgroundColor: "var(--brand-primary)" }}>
        <div className="container py-4">
          <span className="badge bg-success-subtle text-success px-3 py-1.5 rounded-pill mb-3 fw-bold">
            🌟 معرض الأعمال والتميز
          </span>
          <h1 className="fw-black text-white mb-3">مشاريع تخرج متدربي الأكاديمية</h1>
          <p className="lead text-white max-w-2xl mx-auto small mb-0">
            نماذج تطبيقية حقيقية تم تصميمها وإخراجها بواسطة مهندسينا ومتدربينا وفق أعلى المعايير الهندسية والمعمارية لمشاريع اللاندسكيب.
          </p>
        </div>
      </section>

      <div className="container py-5">
        {/* Filter Pills */}
        {availableCourses.length > 0 && (
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-5">
            <button
              onClick={() => selectCourseFilter("all")}
              className={`btn px-4 py-2 rounded-pill small fw-bold transition-all ${
                selectedCourseFilter === "all" ? "btn-success shadow-sm" : "btn-light border text-muted"
              }`}
            >
              جميع الكورسات ({meta.total_all})
            </button>
            {availableCourses.map((c) => (
              <button
                key={c}
                onClick={() => selectCourseFilter(c)}
                className={`btn px-4 py-2 rounded-pill small fw-bold transition-all ${
                  selectedCourseFilter === c ? "btn-success shadow-sm" : "btn-light border text-muted"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* Moderation Feedback */}
        {moderationSuccessMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-4 p-3 mb-4 text-center" role="alert">
            <i className="fa-solid fa-circle-check me-2"></i> {moderationSuccessMsg}
            <button type="button" className="btn-close" onClick={() => setModerationSuccessMsg(null)} aria-label="Close"></button>
          </div>
        )}

        {/* Gallery Grid */}
        {loading ? (
          <div className="py-5 text-center">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">جاري التحميل...</span>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="py-5 text-center text-muted">
            <i className="fa-solid fa-layer-group fs-1 mb-3 opacity-50"></i>
            <h4 className="fw-bold">لا توجد مشاريع منشورة حالياً في المعرض</h4>
            <p className="small mb-4">ستظهر هنا المشاريع المعتمدة فور موافقة المشرف الأكاديمي ونشرها.</p>
            <Link href="/training" className="btn btn-outline-success rounded-pill px-4">
              استكشف برامجنا التدريبية
            </Link>
          </div>
        ) : (
          <div className="row g-4">
            {projects.map((project) => (
              <div className="col-md-6 col-lg-4" key={project.uuid}>
                <div
                  className="card border-0 shadow-sm h-100 rounded-4 overflow-hidden transition-all hover-translate-up"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", cursor: "pointer" }}
                  onClick={() => openLightbox(project)}
                >
                  {/* Cover Image Container */}
                  <div className="position-relative bg-dark" style={{ height: "240px" }}>
                    <Image
                      src={toSameOriginMediaUrl(project.cover_image?.view_url || "/bg/hero-banner.png")}
                      alt={project.project_title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      quality={85}
                      style={{ objectFit: "cover" }}
                    />
                    <div className="position-absolute top-0 start-0 m-3 badge bg-dark bg-opacity-75 rounded-pill px-3 py-1 small">
                      {project.course_title}
                    </div>
                    {user?.is_admin && !project.uuid.startsWith("legacy-") && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger rounded-pill px-3 py-1 position-absolute top-0 end-0 m-3 shadow"
                        style={{ zIndex: 5 }}
                        disabled={unpublishingUuid === project.uuid}
                        onClick={(e) => handleUnpublish(project.uuid, e)}
                        title="إلغاء النشر من المعرض العام"
                      >
                        {unpublishingUuid === project.uuid ? (
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                        ) : (
                          <>
                            <i className="fa-solid fa-eye-slash me-1"></i> إلغاء النشر
                          </>
                        )}
                      </button>
                    )}
                    <div className="position-absolute bottom-0 end-0 m-3 badge bg-success shadow-sm rounded-pill px-3 py-1 small">
                      {project.images.length} صور تصاميم
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 d-flex flex-column justify-content-between flex-grow-1">
                    <div>
                      <h4 className="fw-bold mb-2 text-dark fs-5">
                        {project.project_title}
                      </h4>
                      <div className="d-flex align-items-center gap-2 text-muted small mb-3">
                        <i className="fa-solid fa-user-graduate text-success"></i>
                        <span>المهندس: {project.student_name}</span>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center pt-3 border-top small text-muted">
                      <span>الدفعة #{project.round_number || 1}</span>
                      <span className="text-success fw-bold d-flex align-items-center gap-1">
                        <span>معاينة العمل</span>
                        <i className="fa-solid fa-arrow-left fs-xs"></i>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && meta.total > 0 && (
          <div className="gallery-results-summary text-center text-muted small mt-4">
            عرض {meta.from}–{meta.to} من {meta.total} مشروع
          </div>
        )}

        {!loading && meta.last_page > 1 && (
          <nav className="gallery-pagination" aria-label="صفحات معرض المشاريع" dir="rtl">
            <button
              type="button"
              className="gallery-pagination-btn"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              aria-label="الصفحة السابقة"
            >
              <i className="fa-solid fa-chevron-right" aria-hidden="true" />
              <span>السابق</span>
            </button>

            {pageNumbers.map((item, index) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className="gallery-pagination-ellipsis" aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`gallery-pagination-btn gallery-pagination-number ${item === page ? "is-active" : ""}`}
                  onClick={() => setPage(item)}
                  aria-current={item === page ? "page" : undefined}
                  aria-label={`الصفحة ${item}`}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="gallery-pagination-btn"
              onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
              disabled={page >= meta.last_page}
              aria-label="الصفحة التالية"
            >
              <span>التالي</span>
              <i className="fa-solid fa-chevron-left" aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>

      <GalleryLightbox
        project={activeModalProject}
        activeIndex={activeImageIndex}
        onClose={closeLightbox}
        onChangeIndex={setActiveImageIndex}
        isAdmin={Boolean(user?.is_admin) && !activeModalProject?.uuid.startsWith("legacy-")}
        unpublishing={unpublishingUuid === activeModalProject?.uuid}
        onUnpublish={
          activeModalProject
            ? () => handleUnpublish(activeModalProject.uuid)
            : undefined
        }
      />

      <Footer />
    </main>
  );
}
