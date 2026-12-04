export default function Loading() {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center"
      style={{ minHeight: "60vh" }}
      dir="rtl"
      role="status"
      aria-live="polite"
    >
      <div className="spinner-border text-success" aria-hidden="true"></div>
      <p className="mt-3 mb-0 text-muted">جارٍ تحميل الصفحة...</p>
    </div>
  );
}
