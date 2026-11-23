"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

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

export default function PublicGalleryPage() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<PublishedProject[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>("all");
  const [activeModalProject, setActiveModalProject] = useState<PublishedProject | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await apiRequest("/v1/gallery/projects");
        if (res.ok && res.data) {
          const raw: any = res.data;
          const list: PublishedProject[] = Array.isArray(raw) ? raw : (raw.data || []);
          setProjects(list);
        } else {
          setErrorMsg(res.message || "فشل تحميل معرض المشاريع المعتمدة.");
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "فشل تحميل معرض المشاريع المعتمدة.");
      } finally {
        setLoading(false);
      }
    };

    fetchGallery();
  }, []);

  const courseList = Array.from(new Set(projects.map((p) => p.course_title).filter(Boolean)));

  const filteredProjects = selectedCourseFilter === "all"
    ? projects
    : projects.filter((p) => p.course_title === selectedCourseFilter);

  const openLightbox = (project: PublishedProject) => {
    setActiveModalProject(project);
    setActiveImageIndex(0);
  };

  const closeLightbox = () => {
    setActiveModalProject(null);
  };

  const nextImage = () => {
    if (!activeModalProject) return;
    setActiveImageIndex((prev) => (prev + 1) % activeModalProject.images.length);
  };

  const prevImage = () => {
    if (!activeModalProject) return;
    setActiveImageIndex((prev) => (prev - 1 + activeModalProject.images.length) % activeModalProject.images.length);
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
          <h1 className="fw-black mb-3">مشاريع تخرج متدربي الأكاديمية</h1>
          <p className="lead opacity-75 max-w-2xl mx-auto small mb-0">
            نماذج تطبيقية حقيقية تم تصميمها وإخراجها بواسطة مهندسينا ومتدربينا وفق أعلى المعايير الهندسية والمعمارية لمشاريع اللاندسكيب.
          </p>
        </div>
      </section>

      <div className="container py-5">
        {/* Filter Pills */}
        {courseList.length > 0 && (
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-5">
            <button
              onClick={() => setSelectedCourseFilter("all")}
              className={`btn px-4 py-2 rounded-pill small fw-bold transition-all ${
                selectedCourseFilter === "all" ? "btn-success shadow-sm" : "btn-light border text-muted"
              }`}
            >
              جميع الكورسات ({projects.length})
            </button>
            {courseList.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCourseFilter(c)}
                className={`btn px-4 py-2 rounded-pill small fw-bold transition-all ${
                  selectedCourseFilter === c ? "btn-success shadow-sm" : "btn-light border text-muted"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* Gallery Grid */}
        {loading ? (
          <div className="py-5 text-center">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">جاري التحميل...</span>
            </div>
          </div>
        ) : filteredProjects.length === 0 ? (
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
            {filteredProjects.map((project) => (
              <div className="col-md-6 col-lg-4" key={project.uuid}>
                <div
                  className="card border-0 shadow-sm h-100 rounded-4 overflow-hidden transition-all hover-translate-up"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", cursor: "pointer" }}
                  onClick={() => openLightbox(project)}
                >
                  {/* Cover Image Container */}
                  <div className="position-relative bg-dark" style={{ height: "240px" }}>
                    <img
                      src={project.cover_image?.view_url || "/bg/hero-banner.png"}
                      alt={project.project_title}
                      className="w-100 h-100 object-fit-cover"
                      loading="lazy"
                    />
                    <div className="position-absolute top-0 start-0 m-3 badge bg-dark bg-opacity-75 rounded-pill px-3 py-1 small">
                      {project.course_title}
                    </div>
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
      </div>

      {/* Lightbox Modal */}
      {activeModalProject && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-95"
          style={{ zIndex: 1050 }}
          onClick={closeLightbox}
        >
          <div
            className="position-relative w-100 max-w-5xl p-3 p-md-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={closeLightbox}
              className="btn btn-light position-absolute top-0 end-0 m-3 rounded-circle p-2 shadow-lg"
              title="إغلاق"
            >
              <i className="fa-solid fa-xmark fs-5"></i>
            </button>

            {/* Modal Header */}
            <div className="text-start text-white mb-3">
              <h3 className="fw-bold mb-1">{activeModalProject.project_title}</h3>
              <p className="text-white-50 small mb-0">
                المهندس: {activeModalProject.student_name} | {activeModalProject.course_title} — الدفعة #{activeModalProject.round_number}
              </p>
            </div>

            {/* Main Image Box */}
            <div className="position-relative bg-black rounded-4 overflow-hidden shadow-2xl mb-3 d-flex align-items-center justify-content-center" style={{ minHeight: "400px", maxHeight: "65vh" }}>
              {activeModalProject.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImage}
                    className="btn btn-dark bg-opacity-50 position-absolute start-0 m-3 rounded-circle p-3 text-white"
                  >
                    <i className="fa-solid fa-chevron-right fs-5"></i>
                  </button>
                  <button
                    type="button"
                    onClick={nextImage}
                    className="btn btn-dark bg-opacity-50 position-absolute end-0 m-3 rounded-circle p-3 text-white"
                  >
                    <i className="fa-solid fa-chevron-left fs-5"></i>
                  </button>
                </>
              )}

              <img
                src={activeModalProject.images[activeImageIndex]?.view_url}
                alt={activeModalProject.project_title}
                className="img-fluid rounded-3 object-fit-contain max-vh-60"
              />
            </div>

            {/* Image Thumbnails strip */}
            {activeModalProject.images.length > 1 && (
              <div className="d-flex justify-content-center gap-2 overflow-x-auto py-2">
                {activeModalProject.images.map((img, idx) => (
                  <img
                    key={img.uuid}
                    src={img.view_url}
                    alt="thumbnail"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`rounded-2 object-fit-cover cursor-pointer border-2 ${
                      activeImageIndex === idx ? "border-success opacity-100" : "border-transparent opacity-50"
                    }`}
                    style={{ width: "64px", height: "48px" }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
