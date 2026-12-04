"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/lib/auth-context";
import { LoadingState, PageShell } from "@/components/ui/PagePrimitives";

/**
 * Route-level guard for the whole /admin tree.
 *
 * - Guests are sent to the sign-in page with a return path.
 * - Signed-in non-admins get an explicit 403 screen and never mount the admin
 *   page (so no admin API call can be triggered from the UI).
 *
 * This is UX/defence in depth only: every admin API endpoint independently
 * enforces `auth` + `AdminMiddleware` on the backend.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/signin?redirect=${encodeURIComponent(pathname || "/admin/academy")}`);
    }
  }, [loading, user, router, pathname]);

  if (loading) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <PageShell>
          <LoadingState message="جارٍ التحقق من صلاحيات الدخول..." />
        </PageShell>
        <Footer />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <PageShell>
          <LoadingState message="جارٍ تحويلك إلى صفحة تسجيل الدخول..." />
        </PageShell>
        <Footer />
      </main>
    );
  }

  if (!user.is_admin) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <PageShell>
          <div className="auth-state auth-state-error" role="alert">
            <span className="auth-state-icon">
              <i className="fa-solid fa-lock" aria-hidden="true" />
            </span>
            <h1 className="auth-page-title">403 — غير مصرح بالدخول</h1>
            <p>
              هذه الصفحة مخصصة لإدارة الأكاديمية. لا تملك صلاحية المشرف للوصول إلى لوحة
              الإدارة، وحسابك الحالي حساب متابعة فقط. إذا كنت تعتقد أن ذلك خطأ، يرجى التواصل
              مع إدارة الأكاديمية.
            </p>
            <div className="auth-state-actions">
              <Link href="/user/dashboard" className="ui-btn ui-btn-primary">
                العودة إلى لوحة المتابعة
              </Link>
              <Link href="/" className="ui-btn ui-btn-secondary">
                الصفحة الرئيسية
              </Link>
            </div>
          </div>
        </PageShell>
        <Footer />
      </main>
    );
  }

  return <>{children}</>;
}
