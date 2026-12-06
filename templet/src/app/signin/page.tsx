"use client";

import { useState, Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const res = await login(email, password);
    setLoading(false);

    if (res.ok && res.user) {
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (res.user.is_admin) {
        router.push("/admin/academy");
      } else {
        router.push("/user/dashboard");
      }
    } else {
      setErrorMsg(res.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="تسجيل الدخول" items={[{ label: "الحساب" }]} />

      <section className="signin-section">
        <span className="signin-glow signin-glow-a" aria-hidden="true"></span>
        <span className="signin-glow signin-glow-b" aria-hidden="true"></span>

        <div className="container position-relative">
          <div className="signin-shell">
            <aside className="signin-brand-panel">
              <span className="signin-brand-ring signin-brand-ring-a" aria-hidden="true"></span>
              <span className="signin-brand-ring signin-brand-ring-b" aria-hidden="true"></span>

              <div className="signin-brand-inner">
                <div className="signin-brand-logo">
                  <span className="signin-brand-logo-badge">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo.webp"
                      alt="شعار المكتب الفني لأعمال اللآندسكيب"
                      width={46}
                      height={46}
                      loading="lazy"
                    />
                  </span>
                  <div className="signin-brand-logo-text">
                    <strong>أكاديمية المكتب الفني</strong>
                    <span>لأعمال اللآندسكيب</span>
                  </div>
                </div>

                <h2 className="signin-brand-title">مرحباً بعودتك</h2>
                <p className="signin-brand-text">
                  سجّل دخولك لمتابعة محاضراتك، تسليم مشاريعك، والوصول إلى شهاداتك المعتمدة من مكان واحد.
                </p>

                <ul className="signin-benefits">
                  <li>
                    <span className="signin-benefit-icon">
                      <i className="fa-solid fa-graduation-cap" aria-hidden="true"></i>
                    </span>
                    <div>
                      <strong>متابعة الكورسات</strong>
                      <span>دروسك وموادك التدريبية في مكان واحد</span>
                    </div>
                  </li>
                  <li>
                    <span className="signin-benefit-icon">
                      <i className="fa-solid fa-file-signature" aria-hidden="true"></i>
                    </span>
                    <div>
                      <strong>تسليم المشاريع</strong>
                      <span>ارفع مشاريع التخرج وتابع مراجعة المشرف</span>
                    </div>
                  </li>
                  <li>
                    <span className="signin-benefit-icon">
                      <i className="fa-solid fa-award" aria-hidden="true"></i>
                    </span>
                    <div>
                      <strong>الشهادات المعتمدة</strong>
                      <span>حمّل شهاداتك برقم تحقق دولي</span>
                    </div>
                  </li>
                </ul>

                <div className="signin-brand-footer">
                  <i className="fa-solid fa-headset" aria-hidden="true"></i>
                  <span>تحتاج مساعدة في الدخول؟</span>
                  <Link href="/contact">تواصل مع الدعم</Link>
                </div>
              </div>
            </aside>

            <div className="signin-form-panel">
              <div className="signin-form-head">
                <span className="signin-eyebrow">
                  <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                  دخول آمن للمتدربين والمشرفين
                </span>
                <h1>تسجيل الدخول</h1>
                <p>أدخل بيانات حسابك للوصول إلى لوحة المتابعة الخاصة بك.</p>
              </div>

              {errorMsg && (
                <div className="alert alert-danger signin-alert" role="alert">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="signin-form">
                <div className="signin-field">
                  <label className="form-label" htmlFor="signin-email">
                    البريد الإلكتروني <span className="text-danger">*</span>
                  </label>
                  <div className="signin-input-wrap">
                    <i className="fa-regular fa-envelope signin-input-icon" aria-hidden="true"></i>
                    <input
                      id="signin-email"
                      type="email"
                      required
                      className="form-control signin-input"
                      placeholder="name@example.com"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="signin-field">
                  <div className="signin-label-row">
                    <label className="form-label" htmlFor="signin-password">
                      كلمة المرور <span className="text-danger">*</span>
                    </label>
                    <Link href="/forgot-password" className="signin-inline-link">
                      نسيت كلمة المرور؟
                    </Link>
                  </div>
                  <div className="signin-input-wrap">
                    <i className="fa-solid fa-lock signin-input-icon" aria-hidden="true"></i>
                    <input
                      id="signin-password"
                      type={showPassword ? "text" : "password"}
                      required
                      className="form-control signin-input signin-input-password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="signin-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      aria-pressed={showPassword}
                    >
                      <i className={`fa-regular ${showPassword ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn_1 signin-submit">
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      <span>جاري التحقق...</span>
                    </>
                  ) : (
                    <>
                      <span>تسجيل الدخول</span>
                      <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                    </>
                  )}
                </button>
              </form>

              <div className="signin-divider">
                <span>ليس لديك حساب؟</span>
              </div>

              <Link href="/signup" className="signin-signup-card">
                <span className="signin-signup-icon">
                  <i className="fa-solid fa-user-plus" aria-hidden="true"></i>
                </span>
                <span className="signin-signup-text">
                  <strong>إنشاء حساب متدرب جديد</strong>
                  <span>انضم إلى الأكاديمية وابدأ رحلتك التدريبية</span>
                </span>
                <i className="fa-solid fa-chevron-left signin-signup-arrow" aria-hidden="true"></i>
              </Link>

              <Link href="/" className="signin-back-home">
                <i className="fa-solid fa-house" aria-hidden="true"></i>
                العودة إلى الرئيسية
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="p-5 text-center">جاري التحميل...</div>}>
      <SignInForm />
    </Suspense>
  );
}

