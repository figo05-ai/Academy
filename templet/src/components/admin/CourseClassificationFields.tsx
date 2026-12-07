"use client";

export interface CourseClassificationState {
  catalog_placement: "general" | "training_program";
  training_program: "" | "landscape_design" | "technical_office_diploma" | "irrigation";
  delivery_mode: "" | "live" | "offline" | "recorded" | "hybrid";
  has_digital_content: boolean;
  is_published: boolean;
  is_featured: boolean;
  instructor_ids: number[];
}

interface InstructorOption {
  id: number;
  uuid: string;
  slug: string;
  name: string;
}

interface CourseClassificationFieldsProps {
  value: CourseClassificationState;
  onChange: (next: CourseClassificationState) => void;
  instructors: InstructorOption[];
  idPrefix: string;
}

export default function CourseClassificationFields({
  value,
  onChange,
  instructors,
  idPrefix,
}: CourseClassificationFieldsProps) {
  const toggleInstructor = (id: number) => {
    const exists = value.instructor_ids.includes(id);
    const nextIds = exists
      ? value.instructor_ids.filter((item) => item !== id)
      : [...value.instructor_ids, id];
    onChange({ ...value, instructor_ids: nextIds });
  };

  return (
    <div
      className="p-3 p-md-4 rounded-4 border mb-3"
      style={{ backgroundColor: "#F8FAF9", borderColor: "#DCE6E1" }}
      dir="rtl"
    >
      {/* مكان ظهور الكورس */}
      <div className="mb-3">
        <label className="form-label fw-bold small mb-2 d-block" style={{ color: "#1F5E48" }}>
          مكان ظهور الكورس
        </label>
        <div className="row g-2">
          <div className="col-12 col-sm-6">
            <button
              type="button"
              onClick={() =>
                onChange({ ...value, catalog_placement: "general", training_program: "" })
              }
              className="w-100 p-2 px-3 rounded-3 border text-end d-flex align-items-center justify-content-between"
              style={{
                backgroundColor: value.catalog_placement === "general" ? "rgba(31, 94, 72, 0.08)" : "#FFFFFF",
                borderColor: value.catalog_placement === "general" ? "#1F5E48" : "#DEE2E6",
                color: value.catalog_placement === "general" ? "#1F5E48" : "#2C3E35",
                fontWeight: 600,
                fontSize: "0.875rem",
              }}
            >
              <span>كورس عام (جميع الكورسات)</span>
              <i
                className={
                  value.catalog_placement === "general"
                    ? "fa-solid fa-circle-dot"
                    : "fa-regular fa-circle text-muted"
                }
                aria-hidden="true"
              ></i>
            </button>
          </div>
          <div className="col-12 col-sm-6">
            <button
              type="button"
              onClick={() => onChange({ ...value, catalog_placement: "training_program" })}
              className="w-100 p-2 px-3 rounded-3 border text-end d-flex align-items-center justify-content-between"
              style={{
                backgroundColor:
                  value.catalog_placement === "training_program" ? "rgba(31, 94, 72, 0.08)" : "#FFFFFF",
                borderColor: value.catalog_placement === "training_program" ? "#1F5E48" : "#DEE2E6",
                color: value.catalog_placement === "training_program" ? "#1F5E48" : "#2C3E35",
                fontWeight: 600,
                fontSize: "0.875rem",
              }}
            >
              <span>ضمن برامج التدريب</span>
              <i
                className={
                  value.catalog_placement === "training_program"
                    ? "fa-solid fa-circle-dot"
                    : "fa-regular fa-circle text-muted"
                }
                aria-hidden="true"
              ></i>
            </button>
          </div>
        </div>
      </div>

      {/* برنامج التدريب */}
      {value.catalog_placement === "training_program" && (
        <div className="mb-3">
          <label htmlFor={`${idPrefix}-training-program`} className="form-label fw-bold small mb-2">
            برنامج التدريب <span className="text-danger">*</span>
          </label>
          <select
            id={`${idPrefix}-training-program`}
            className="form-select rounded-3 py-2"
            required
            value={value.training_program}
            onChange={(e) =>
              onChange({
                ...value,
                training_program: e.target.value as CourseClassificationState["training_program"],
              })
            }
          >
            <option value="">اختر برنامج التدريب...</option>
            <option value="landscape_design">برامج تصميم اللآندسكيب</option>
            <option value="technical_office_diploma">دبلومة المكتب الفني</option>
            <option value="irrigation">برنامج تصميم شبكات الري</option>
          </select>
        </div>
      )}

      {/* نظام التقديم والمحتوى والنشر */}
      <div className="row g-3 mb-3 align-items-end">
        <div className="col-12 col-md-5">
          <label htmlFor={`${idPrefix}-delivery-mode`} className="form-label fw-bold small mb-2">
            نظام التقديم
          </label>
          <select
            id={`${idPrefix}-delivery-mode`}
            className="form-select rounded-3 py-2"
            value={value.delivery_mode}
            onChange={(e) =>
              onChange({
                ...value,
                delivery_mode: e.target.value as CourseClassificationState["delivery_mode"],
              })
            }
          >
            <option value="live">أونلاين مباشر + تسجيلات المحاضرات</option>
            <option value="offline">حضوري (Offline)</option>
            <option value="recorded">تسجيلات المحاضرات</option>
            <option value="hybrid">مدمج (Hybrid)</option>
          </select>
        </div>

        <div className="col-12 col-md-7 d-flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, has_digital_content: !value.has_digital_content })}
            className="btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 border"
            style={{
              backgroundColor: value.has_digital_content ? "#1F5E48" : "#FFFFFF",
              borderColor: value.has_digital_content ? "#1F5E48" : "#DEE2E6",
              color: value.has_digital_content ? "#FFFFFF" : "#2C3E35",
              fontWeight: 600,
              fontSize: "0.82rem",
            }}
          >
            <i
              className={value.has_digital_content ? "fa-solid fa-square-check" : "fa-regular fa-square"}
              aria-hidden="true"
            ></i>
            <span>محتوى رقمي / ملفات</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...value, is_published: !value.is_published })}
            className="btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 border"
            style={{
              backgroundColor: value.is_published ? "#1F5E48" : "#FFFFFF",
              borderColor: value.is_published ? "#1F5E48" : "#DEE2E6",
              color: value.is_published ? "#FFFFFF" : "#2C3E35",
              fontWeight: 600,
              fontSize: "0.82rem",
            }}
          >
            <i
              className={value.is_published ? "fa-solid fa-eye" : "fa-solid fa-eye-slash"}
              aria-hidden="true"
            ></i>
            <span>{value.is_published ? "منشور للجمهور" : "مسودة (مخفي)"}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...value, is_featured: !value.is_featured })}
            className="btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 border"
            style={{
              backgroundColor: value.is_featured ? "#FFF7E6" : "#FFFFFF",
              borderColor: value.is_featured ? "#F59E0B" : "#DEE2E6",
              color: value.is_featured ? "#92400E" : "#2C3E35",
              fontWeight: 600,
              fontSize: "0.82rem",
            }}
            aria-pressed={value.is_featured}
            title="تظهر الكورسات المعلّمة بنجمة في الصفحة الرئيسية"
          >
            <i
              className={value.is_featured ? "fa-solid fa-star" : "fa-regular fa-star"}
              style={{ color: value.is_featured ? "#D97706" : undefined }}
              aria-hidden="true"
            ></i>
            <span>{value.is_featured ? "ظاهر في الرئيسية" : "إظهار في الرئيسية"}</span>
          </button>
        </div>
      </div>

      {/* المدربون */}
      {instructors.length > 0 && (
        <div>
          <label className="form-label fw-bold small mb-2 d-block">المدربون</label>
          <div className="d-flex flex-wrap gap-2">
            {instructors.map((inst) => {
              const selected = value.instructor_ids.includes(inst.id);
              return (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => toggleInstructor(inst.id)}
                  className="btn btn-sm rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 border"
                  style={{
                    backgroundColor: selected ? "rgba(31, 94, 72, 0.12)" : "#FFFFFF",
                    borderColor: selected ? "#1F5E48" : "#DEE2E6",
                    color: selected ? "#1F5E48" : "#2C3E35",
                    fontWeight: selected ? 700 : 500,
                    fontSize: "0.82rem",
                  }}
                >
                  <i
                    className={selected ? "fa-solid fa-circle-check" : "fa-regular fa-circle"}
                    aria-hidden="true"
                  ></i>
                  <span>{inst.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
