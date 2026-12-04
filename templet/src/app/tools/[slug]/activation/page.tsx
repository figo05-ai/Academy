"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

function ActivationContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = (searchParams.get("code") || "").toUpperCase();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toolName, setToolName] = useState("الأداة");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push(`/signin?redirect=${encodeURIComponent(`/tools/${params.slug}/activation?code=${code}`)}`);
      return;
    }
    if (!code) {
      setError("رمز الربط غير موجود.");
      setLoading(false);
      return;
    }
    apiRequest<{ tool: { name_ar: string } }>(`/v1/tools/${params.slug}/activation/device-code/verify?code=${encodeURIComponent(code)}`)
      .then((res) => {
        if (!res.ok) setError(res.message || "رمز الربط غير صالح أو منتهي الصلاحية.");
        else setToolName(res.data?.tool?.name_ar || "الأداة");
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, code, params.slug, router]);

  const decide = async (action: "approve" | "reject") => {
    setWorking(true);
    setError(null);
    const res = await apiRequest<{ redirect_url?: string }>(`/v1/tools/${params.slug}/activation/${action}`, {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    if (!res.ok) {
      setError(res.message || "تعذر معالجة طلب الربط.");
      setWorking(false);
      return;
    }
    if (action === "approve" && res.data?.redirect_url) {
      router.push(res.data.redirect_url);
      return;
    }
    router.push(`/tools/${params.slug}`);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <section className="section_padding" style={{ minHeight: "70vh", background: "var(--bg-page)" }}>
        <div className="container">
          <div className="card border-0 shadow-sm p-4 p-md-5 mx-auto" style={{ maxWidth: 620, borderRadius: 24, border: "1px solid var(--border-color)" }}>
            <div className="text-center mb-4">
              <div className="tool-detail-icon-wrap mb-3 d-inline-flex align-items-center justify-content-center" style={{ background: "var(--accent-mint)", color: "var(--brand-action)" }}>
                <i className="fas fa-shield-halved"></i>
              </div>
              <h1 className="h3 fw-bold" style={{ color: "var(--brand-primary)" }}>تفويض جهاز {toolName}</h1>
              <p className="text-muted small mb-0">راجع رمز الربط قبل منح الجهاز صلاحية الوصول إلى ترخيصك.</p>
            </div>
            {loading ? <p className="text-center text-muted">جارٍ التحقق من الرمز…</p> : error ? (
              <div className="alert alert-danger small">{error}</div>
            ) : (
              <>
                <div className="p-3 rounded-3 mb-3 text-center" style={{ background: "var(--bg-alt)", border: "1px dashed var(--accent-mint)" }}>
                  <span className="text-muted small d-block mb-1">رمز الجهاز</span>
                  <strong className="fs-4" dir="ltr" style={{ letterSpacing: 4 }}>{code}</strong>
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="tool-action-btn flex-grow-1 justify-content-center" disabled={working} onClick={() => decide("approve")}>
                    <i className="fas fa-check me-2"></i>موافقة على الربط
                  </button>
                  <button type="button" className="activation-contact-btn flex-grow-1" disabled={working} onClick={() => decide("reject")}>رفض</button>
                </div>
              </>
            )}
            <Link href={`/tools/${params.slug}`} className="d-block text-center small mt-4 text-muted">العودة إلى صفحة الأداة</Link>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

export default function ToolActivationPage() {
  return <Suspense fallback={<div className="p-5 text-center">جارٍ التحميل…</div>}><ActivationContent /></Suspense>;
}
