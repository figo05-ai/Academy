"use client";

export interface CourseTopicDraft {
  title: string;
  description: string;
}

interface CourseTopicsFieldsProps {
  value: CourseTopicDraft[];
  onChange: (next: CourseTopicDraft[]) => void;
  idPrefix: string;
}

export default function CourseTopicsFields({ value, onChange, idPrefix }: CourseTopicsFieldsProps) {
  const update = (index: number, patch: Partial<CourseTopicDraft>) => {
    onChange(value.map((topic, i) => (i === index ? { ...topic, ...patch } : topic)));
  };

  const addTopic = () => onChange([...value, { title: "", description: "" }]);

  const removeTopic = (index: number) => onChange(value.filter((_, i) => i !== index));

  const moveTopic = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div
      className="p-3 p-md-4 rounded-4 border mb-3"
      style={{ backgroundColor: "#F8FAF9", borderColor: "#DCE6E1" }}
      dir="rtl"
    >
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h6 className="fw-black mb-1" style={{ color: "#1F5E48" }}>
            <i className="fa-solid fa-list-check text-success me-2" aria-hidden="true" />
            محاور الكورس
          </h6>
          <p className="text-muted small mb-0">
            المحاور التي تظهر للزائر في صفحة الكورس. يمكنك ترتيبها أو حذفها.
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-outline-success rounded-pill px-3" onClick={addTopic}>
          <i className="fa-solid fa-plus me-1" aria-hidden="true" />
          إضافة محور
        </button>
      </div>

      {value.length === 0 ? (
        <div className="text-muted small text-center py-3 border rounded-3 bg-white">
          لا توجد محاور مضافة لهذا الكورس بعد.
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {value.map((topic, index) => (
            <div key={`${idPrefix}-topic-${index}`} className="p-3 bg-white rounded-3 border">
              <div className="d-flex align-items-start gap-2">
                <span
                  className="badge bg-success-subtle text-success border border-success-subtle rounded-pill mt-1"
                  style={{ minWidth: 34 }}
                >
                  {index + 1}
                </span>
                <div className="flex-grow-1 d-flex flex-column gap-2">
                  <input
                    type="text"
                    className="form-control form-control-sm rounded-3"
                    placeholder="عنوان المحور (مثال: أسس وعناصر تصميم اللآندسكيب)"
                    value={topic.title}
                    onChange={(event) => update(index, { title: event.target.value })}
                    aria-label={`عنوان المحور ${index + 1}`}
                  />
                  <textarea
                    className="form-control form-control-sm rounded-3"
                    rows={2}
                    placeholder="وصف مختصر للمحور (اختياري)"
                    value={topic.description}
                    onChange={(event) => update(index, { description: event.target.value })}
                    aria-label={`وصف المحور ${index + 1}`}
                  />
                </div>
                <div className="d-flex flex-column gap-1">
                  <button
                    type="button"
                    className="btn btn-sm btn-light border"
                    onClick={() => moveTopic(index, -1)}
                    disabled={index === 0}
                    aria-label={`تحريك المحور ${index + 1} لأعلى`}
                    title="لأعلى"
                  >
                    <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light border"
                    onClick={() => moveTopic(index, 1)}
                    disabled={index === value.length - 1}
                    aria-label={`تحريك المحور ${index + 1} لأسفل`}
                    title="لأسفل"
                  >
                    <i className="fa-solid fa-arrow-down" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => removeTopic(index)}
                    aria-label={`حذف المحور ${index + 1}`}
                    title="حذف"
                  >
                    <i className="fa-solid fa-trash" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
