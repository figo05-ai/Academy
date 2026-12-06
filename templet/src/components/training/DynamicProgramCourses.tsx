"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiRequest } from "@/lib/api";

interface DynamicInstructor {
  id: number;
  uuid: string;
  slug: string;
  name: string;
}

interface DynamicCourseTopic {
  id?: number;
  title: string;
  description?: string | null;
}

interface DynamicCourse {
  uuid: string;
  title: string;
  description: string;
  price: number;
  image_url: string | null;
  delivery_mode?: string | null;
  has_digital_content?: boolean;
  instructors?: DynamicInstructor[];
  topics?: DynamicCourseTopic[];
}

interface DynamicProgramCoursesProps {
  program: "landscape_design" | "technical_office_diploma" | "irrigation";
}

const DELIVERY_LABELS: Record<string, string> = {
  live: "أونلاين مباشر + تسجيلات المحاضرات",
  offline: "حضوري",
  recorded: "تسجيلات المحاضرات",
  hybrid: "أونلاين مباشر + تسجيلات المحاضرات",
};

export default function DynamicProgramCourses({ program }: DynamicProgramCoursesProps) {
  const [courses, setCourses] = useState<DynamicCourse[]>([]);

  useEffect(() => {
    apiRequest<{ data: DynamicCourse[] }>(
      `/v1/courses/public?catalog_placement=training_program&training_program=${program}`
    ).then((res) => {
      if (res.ok && Array.isArray(res.data?.data)) {
        setCourses(res.data.data);
      }
    });
  }, [program]);

  if (courses.length === 0) return null;

  return (
    <div className="mt-5 pt-4 border-top">
      <div className="row g-4">
        {courses.map((course) => (
          <div key={course.uuid} className="col-lg-4 col-md-6">
            <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden bg-white">
              {course.image_url && (
                <div style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#F3F6F4", overflow: "hidden" }}>
                  <Image
                    src={course.image_url}
                    alt={course.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    quality={85}
                    style={{ objectFit: "cover" }}
                  />
                </div>
              )}
              <div className="card-body p-4 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    {course.delivery_mode && DELIVERY_LABELS[course.delivery_mode] && (
                      <span className="badge rounded-pill" style={{ backgroundColor: "rgba(31, 94, 72, 0.1)", color: "#1F5E48" }}>
                        {DELIVERY_LABELS[course.delivery_mode]}
                      </span>
                    )}
                    {course.has_digital_content && (
                      <span className="badge rounded-pill bg-light text-dark border">
                        محتوى رقمي
                      </span>
                    )}
                  </div>
                  <h4 className="fw-bold mb-2" style={{ color: "#1F5E48", fontSize: "1.15rem" }}>
                    {course.title}
                  </h4>
                  <p
                    className={`text-muted small mb-3 ${course.description.length > 1000 ? "course-card-description-clamp" : ""}`}
                    style={{ lineHeight: 1.7, whiteSpace: "pre-line" }}
                  >
                    {course.description}
                  </p>

                  {course.topics && course.topics.length > 0 && (
                    <ul className="list-unstyled small text-muted mb-3 d-flex flex-column gap-1">
                      {course.topics.slice(0, 4).map((topic, index) => (
                        <li key={topic.id ?? index} className="d-flex align-items-start gap-2">
                          <i className="fa-solid fa-circle-check text-success mt-1" style={{ fontSize: "0.7rem" }} aria-hidden="true" />
                          <span>{topic.title}</span>
                        </li>
                      ))}
                      {course.topics.length > 4 && (
                        <li className="text-success fw-semibold" style={{ fontSize: "0.78rem" }}>
                          + {course.topics.length - 4} محاور أخرى في التفاصيل
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <div>
                  {course.instructors && course.instructors.length > 0 && (
                    <div className="mb-3 pt-2 border-top small text-muted">
                      <i className="fa-solid fa-chalkboard-user me-1" style={{ color: "#1F5E48" }} aria-hidden="true"></i>
                      <span>المدرب: </span>
                      <span className="fw-semibold text-dark">
                        {course.instructors.map((i) => i.name).join(" • ")}
                      </span>
                    </div>
                  )}

                  <div className="d-flex align-items-center justify-content-between">
                    <span className="fw-bold" style={{ color: "#1F5E48" }}>
                      {course.price > 0 ? `${course.price} ج.م` : ""}
                    </span>
                    <Link
                      href={`/single-course?id=${course.uuid}`}
                      className="btn btn-sm rounded-pill px-3 fw-semibold"
                      style={{ backgroundColor: "#1F5E48", color: "#FFFFFF" }}
                    >
                      تفاصيل الكورس
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
