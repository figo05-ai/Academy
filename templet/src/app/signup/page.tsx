"use client";

import React, { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function SignUpPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [englishName, setEnglishName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setFieldErrors({});

    if (password !== passwordConfirmation) {
      setErrorMsg("كلمتا المرور غير متطابقتين.");
      return;
    }

    if (!agreeTerms) {
      setErrorMsg("يرجى الموافقة على شروط الاستخدام وضوابط التسجيل بالأكاديمية.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          official_english_name: englishName.trim() || undefined,
          email: email.trim().toLowerCase(),
          password,
          password_confirmation: passwordConfirmation,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "فشل تسجيل الحساب، يرجى التحقق من صحة البيانات.");
        if (data.errors) {
          setFieldErrors(data.errors);
        }
        setLoading(false);
        return;
      }

      await refreshUser();
      router.push("/user/dashboard");
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
      setLoading(false);
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="إنشاء حساب متدرب جديد" items={[{ label: "حساب جديد" }]} />

      <section className="section_padding py-5" style={{ backgroundColor: "#f8fafc" }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-7 col-md-9">
              <div
                className="card p-4 p-md-5 border-0 shadow-sm"
                style={{ borderRadius: "20px", backgroundColor: "#ffffff" }}
              >
                <div className="text-center mb-4">
                  <span className="badge px-3 py-1.5 rounded-pill mb-2 fw-bold" style={{ backgroundColor: "#e8f5e9", color: "#1b5e20" }}>
                    <i className="fa-solid fa-graduation-cap me-1"></i> بوابة الطلاب والمتدربين
                  </span>
                  <h3 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                    انضم إلى أكاديمية المكتب الفني
                  </h3>
                  <p className="text-muted small">
                    سجل حسابك للوصول إلى المحاضرات الهندسية، تسليم مشاريع التخرج، واستخراج الشهادات المعتمدة.
                  </p>
                </div>

                {errorMsg && (
                  <div className="alert alert-danger rounded-4 py-2.5 px-3 small mb-4 d-flex align-items-center gap-2">
                    <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                    <div>{errorMsg}</div>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-dark">
                      الاسم الكامل (باللغة العربية) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className={`form-control rounded-3 ${fieldErrors.name ? "is-invalid" : ""}`}
                      placeholder="مثال: م. أحمد محمد إبراهيم"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {fieldErrors.name && (
                      <div className="invalid-feedback small">{fieldErrors.name[0]}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-dark">
                      الاسم الرسمي بالإنجليزية (كما يظهر في الشهادات المعتمدة)
                    </label>
                    <input
                      type="text"
                      className="form-control rounded-3"
                      placeholder="e.g. Ahmed Mohamed Ibrahim"
                      value={englishName}
                      onChange={(e) => setEnglishName(e.target.value)}
                    />
                    <div className="form-text small text-muted" style={{ fontSize: "11px" }}>
                      اختياري أثناء التسجيل، ويتم استخدامه لطباعة الشهادات المعتمدة برقم تحقق دولي.
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-dark">
                      البريد الإلكتروني <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      className={`form-control rounded-3 ${fieldErrors.email ? "is-invalid" : ""}`}
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    {fieldErrors.email && (
                      <div className="invalid-feedback small">{fieldErrors.email[0]}</div>
                    )}
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-dark">
                        كلمة المرور <span className="text-danger">*</span>
                      </label>
                      <input
                        type="password"
                        required
                        className={`form-control rounded-3 ${fieldErrors.password ? "is-invalid" : ""}`}
                        placeholder="8 أحرف على الأقل"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      {fieldErrors.password && (
                        <div className="invalid-feedback small">{fieldErrors.password[0]}</div>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold text-dark">
                        تأكيد كلمة المرور <span className="text-danger">*</span>
                      </label>
                      <input
                        type="password"
                        required
                        className="form-control rounded-3"
                        placeholder="أعد إدخال كلمة المرور"
                        value={passwordConfirmation}
                        onChange={(e) => setPasswordConfirmation(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="mb-4 form-check">
                    <input
                      type="checkbox"
                      required
                      className="form-check-input ms-2"
                      id="terms"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <label className="form-check-label text-muted small" htmlFor="terms">
                      أوافق على <Link href="/contact" className="text-decoration-underline text-success">شروط الاستخدام</Link> وسياسة الخصوصية وقواعد التدريب بالأكاديمية.
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success w-100 py-2.5 rounded-pill fw-bold shadow-sm mb-3 d-flex justify-content-center align-items-center gap-2"
                    disabled={loading}
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    {loading ? (
                      <>
                        <div className="spinner-border spinner-border-sm text-white" role="status"></div>
                        <span>جاري إنشاء الحساب...</span>
                      </>
                    ) : (
                      <>
                        <span>إنشاء الحساب وبدء التدريب</span>
                        <i className="fa-solid fa-arrow-left"></i>
                      </>
                    )}
                  </button>

                  <p className="text-center text-muted small mb-0">
                    لديك حساب بالفعل؟{" "}
                    <Link href="/signin" className="fw-bold text-success text-decoration-none">
                      تسجيل الدخول من هنا
                    </Link>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
