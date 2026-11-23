import Link from "next/link";

export default function ToolsActivationNotice() {
  return (
    <section className="tools-activation-section py-4 mb-5" dir="rtl">
      <div className="container">
        <div className="tools-activation-card p-4 p-md-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <div className="d-flex align-items-center gap-2 mb-2">
                <span className="tools-activation-badge">إرشادات التفعيل والترخيص</span>
              </div>
              <h3 className="tools-activation-title mb-3">
                كيفية تشغيل وتفعيل الأدوات الهندسية على جهازك
              </h3>
              <p className="tools-activation-desc text-muted mb-3">
                جميع الأدوات البرمجية تتبع نظام الترخيص والحماية المعتمد في الأكاديمية. لكل أداة ترخيص مستقل مرتبط بحسابك المسجل، ويتم التحقق من الصلاحية تلقائياً عند فتح الأداة داخل بيئة العمل الهندسية.
              </p>

              <div className="row g-3 pt-2">
                <div className="col-sm-6">
                  <div className="activation-step d-flex align-items-start gap-2">
                    <span className="step-num">1</span>
                    <div>
                      <strong className="d-block mb-1">تسجيل الحساب</strong>
                      <span className="text-muted small">قم بإنشاء حسابك أو تسجيل الدخول على المنصة.</span>
                    </div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="activation-step d-flex align-items-start gap-2">
                    <span className="step-num">2</span>
                    <div>
                      <strong className="d-block mb-1">تثبيت الأداة</strong>
                      <span className="text-muted small">حمّل المثبت وثبته أثناء إغلاق البرنامج الهندسي.</span>
                    </div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="activation-step d-flex align-items-start gap-2">
                    <span className="step-num">3</span>
                    <div>
                      <strong className="d-block mb-1">تفعيل الترخيص</strong>
                      <span className="text-muted small">تفعيل صلاحية المنتج لحسابك من قبل الإدارة.</span>
                    </div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="activation-step d-flex align-items-start gap-2">
                    <span className="step-num">4</span>
                    <div>
                      <strong className="d-block mb-1">ربط الجهاز</strong>
                      <span className="text-muted small">تسجيل الدخول من شاشة الأداة للربط والتشغيل الفوري.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-4 text-center">
              <div className="activation-action-box p-4 bg-white rounded-3 shadow-sm text-center">
                <div className="activation-icon-wrap mx-auto mb-3">
                  <i className="fas fa-shield-alt text-brand" aria-hidden="true"></i>
                </div>
                <h4 className="h6 fw-bold mb-2">هل لديك استفسار حول الترخيص؟</h4>
                <p className="text-muted small mb-3">
                  فريق الدعم الفني جاهز لمساعدتك في تفعيل أدواتك وربط حسابك بكل سهولة.
                </p>
                <div className="d-flex flex-column gap-2">
                  <Link href="/signin" className="activation-signin-btn w-100">
                    <i className="fas fa-sign-in-alt ms-2" aria-hidden="true"></i>
                    <span>تسجيل الدخول للحساب</span>
                  </Link>
                  <Link href="/contact" className="activation-contact-btn w-100">
                    <i className="fas fa-headset ms-2" aria-hidden="true"></i>
                    <span>تواصل مع الدعم الفني</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
