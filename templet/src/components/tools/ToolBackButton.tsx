import Link from "next/link";

export default function ToolBackButton() {
  return (
    <div className="tool-back-bar py-3 mb-2" dir="rtl">
      <Link href="/tools" className="tool-back-link d-inline-flex align-items-center gap-2">
        <i className="fas fa-arrow-right tool-back-arrow" aria-hidden="true"></i>
        <span>العودة إلى كافة الأدوات الهندسية</span>
      </Link>
    </div>
  );
}
