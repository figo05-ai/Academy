"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNavigation from "@/components/admin/AdminNavigation";
import type { AdminToolRow } from "@/components/admin/tools/ToolListTable";
import { apiRequest } from "@/lib/api";
import { invalidateToolsNavCache } from "@/lib/tools-nav-context";
import { useAuth } from "@/lib/auth-context";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { EmptyState, LoadingState, PageShell } from "@/components/ui/PagePrimitives";
import styles from "./AdminToolsPage.module.css";

type StatusFilter = "all" | "draft" | "published" | "archived";
type ToolAction = "publish" | "unpublish" | "archive" | "restore";

interface ToolsResponse {
    tools: AdminToolRow[];
    meta: { current_page: number; last_page: number; total: number };
    stats: { total: number; draft: number; published: number; archived: number };
}

// The existing AdminToolRow is reused. These extra properties are presentation-only
// fallbacks; no backend contract or database schema is changed by this page.
type ToolPresentation = {
    name_en?: string | null;
    slug?: string | null;
    status?: string | null;
    display_order?: number | string | null;
    sort_order?: number | string | null;
    versions_count?: number | null;
    version_count?: number | null;
    current_version?: string | { version?: string; version_number?: string } | null;
    latest_version?: string | { version?: string; version_number?: string } | null;
    activation_provider?: string | null;
    activation_config?: { provider?: string | null } | null;
};

function presentTool(tool: AdminToolRow) {
    const row = tool as AdminToolRow & ToolPresentation;
    const versionData = row.current_version ?? row.latest_version;
    const version =
        typeof versionData === "string"
            ? versionData
            : versionData?.version_number ?? versionData?.version ?? "—";

    return {
        name: tool.name_ar || row.name_en || "أداة بدون اسم",
        subtitle: [row.name_en, row.slug].filter(Boolean).join(" · "),
        status: row.status ?? "unknown",
        order: row.display_order ?? row.sort_order ?? "—",
        version,
        versionsCount: row.versions_count ?? row.version_count,
        provider: row.activation_provider ?? row.activation_config?.provider ?? "none",
    };
}

function statusText(value: string) {
    switch (value) {
        case "published": return "منشورة";
        case "draft": return "مسودة";
        case "archived": return "مؤرشفة";
        default: return "غير محددة";
    }
}

function providerText(value: string) {
    switch (value.toLowerCase()) {
        case "autocad": return "AutoCAD";
        case "sketchup": return "SketchUp";
        case "maxtree": return "Maxtree";
        case "none": return "بدون تفعيل";
        default: return value;
    }
}

export default function AdminToolsPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const feedback = useFeedback();

    const [data, setData] = useState<ToolsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [draftSearch, setDraftSearch] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<StatusFilter>("all");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [workingId, setWorkingId] = useState<string | null>(null);
    const requestId = useRef(0);

    const load = useCallback(async () => {
        const id = ++requestId.current;
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
            status,
            page: String(page),
            per_page: String(perPage),
        });
        if (search) params.set("search", search);

        try {
            const res = await apiRequest<ToolsResponse>(`/v1/admin/tools?${params.toString()}`);
            if (id !== requestId.current) return;

            if (res.status === 401) {
                router.replace("/signin?redirect=/admin/academy/tools");
                return;
            }
            if (res.status === 403) {
                setData(null);
                setError("ليس لديك تصريح لإدارة الأدوات. تواصل مع المشرف العام إذا كنت تحتاج إلى هذه الصلاحية.");
                return;
            }
            if (res.ok && res.data) {
                setData(res.data);
                // Page could become empty after a publish/filter operation.
                if (page > Math.max(1, res.data.meta.last_page)) {
                    setPage(Math.max(1, res.data.meta.last_page));
                }
            } else {
                setError(res.message || "تعذر تحميل الأدوات. حاول مرة أخرى.");
            }
        } catch {
            if (id === requestId.current) setError("تعذر الاتصال بالخادم. تحقق من الاتصال ثم أعد المحاولة.");
        } finally {
            if (id === requestId.current) setLoading(false);
        }
    }, [page, perPage, router, search, status]);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.replace("/signin?redirect=/admin/academy/tools");
            return;
        }
        if (!user.can_manage_tools) {
            setError("لا تملك صلاحية إدارة الأدوات. يجب منحك هذه الصلاحية من المشرف العام.");
            setLoading(false);
            return;
        }
        void load();
    }, [authLoading, user, router, load]);

    const act = async (tool: AdminToolRow, verb: ToolAction) => {
        if (workingId) return;
        if (verb === "archive" || verb === "unpublish") {
            const archived = verb === "archive";
            const accepted = await feedback.confirm({
                title: archived ? "تأكيد أرشفة الأداة" : "تأكيد إلغاء النشر",
                message: archived
                    ? `هل تريد أرشفة «${tool.name_ar}»؟ ستُخفى الأداة من الموقع مع الاحتفاظ ببياناتها.`
                    : `هل تريد إلغاء نشر «${tool.name_ar}»؟ لن تظهر الأداة للزوار، لكن بياناتها ستبقى محفوظة.`,
                confirmLabel: archived ? "أرشفة الأداة" : "إلغاء النشر",
                destructive: true,
            });
            if (!accepted) return;
        }

        setWorkingId(tool.uuid);
        setNotice(null);
        setError(null);
        try {
            const res = await apiRequest(`/v1/admin/tools/${tool.uuid}/${verb}`, { method: "POST" });
            if (!res.ok) {
                setError(res.message || "تعذر تنفيذ الإجراء. حاول مرة أخرى.");
            } else {
                const text: Record<ToolAction, string> = {
                    publish: "تم نشر الأداة بنجاح.",
                    unpublish: "تم إلغاء نشر الأداة.",
                    archive: "تمت أرشفة الأداة.",
                    restore: "تمت استعادة الأداة من الأرشيف.",
                };
                setNotice(text[verb]);
                invalidateToolsNavCache();
                await load();
            }
        } catch {
            setError("حدث خطأ أثناء تنفيذ الإجراء. حاول مرة أخرى.");
        } finally {
            setWorkingId(null);
        }
    };

    const currentPage = data?.meta.current_page ?? page;
    const lastPage = Math.max(1, data?.meta.last_page ?? 1);
    const totalMatching = data?.meta.total ?? 0;

    const toolActions = (tool: AdminToolRow) => {
        const p = presentTool(tool);
        const busy = workingId !== null;
        return (
            <div className={styles.actions}>
                <Link className={`${styles.actionBtn} ${styles.editBtn}`} href={`/admin/academy/tools/${tool.uuid}`}>
                    <i className="fas fa-pen" aria-hidden="true" /> <span>تعديل</span>
                </Link>
                <Link className={styles.actionBtn} href={`/admin/academy/tools/${tool.uuid}/activation`}>
                    <i className="fas fa-key" aria-hidden="true" /> <span>التراخيص</span>
                </Link>
                {p.status === "draft" && (
                    <button type="button" className={`${styles.actionBtn} ${styles.publishBtn}`} disabled={busy} onClick={() => void act(tool, "publish")}>
                        <i className="fas fa-check" aria-hidden="true" /> <span>نشر</span>
                    </button>
                )}
                {p.status === "published" && (
                    <button type="button" className={`${styles.actionBtn} ${styles.mutedBtn}`} disabled={busy} onClick={() => void act(tool, "unpublish")}>
                        <i className="fas fa-eye-slash" aria-hidden="true" /> <span>إلغاء النشر</span>
                    </button>
                )}
                {p.status === "archived" ? (
                    <button type="button" className={`${styles.actionBtn} ${styles.publishBtn}`} disabled={busy} onClick={() => void act(tool, "restore")}>
                        <i className="fas fa-rotate-left" aria-hidden="true" /> <span>استعادة</span>
                    </button>
                ) : (
                    <button type="button" className={`${styles.actionBtn} ${styles.archiveBtn}`} disabled={busy} onClick={() => void act(tool, "archive")}>
                        <i className="fas fa-box-archive" aria-hidden="true" /> <span>أرشفة</span>
                    </button>
                )}
            </div>
        );
    };

    const resetFilters = () => {
        setDraftSearch("");
        setSearch("");
        setStatus("all");
        setPage(1);
    };

    return (
        <main className="main-wrapper" dir="rtl">
            <Header />
            <PageShell className={`admin-tools-page ${styles.page}`}>
                <AdminNavigation currentSection="tools" breadcrumbs={[{ label: "إدارة الأدوات" }]} />

                <section className={styles.hero} aria-labelledby="tools-title">
                    <div className={styles.heroText}>
                        <span className={styles.eyebrow}>
                            <i className="fas fa-toolbox" aria-hidden="true" /> إدارة المحتوى والإصدارات
                        </span>
                        <h1 id="tools-title">إدارة الأدوات الهندسية</h1>
                        <p>أضف الأدوات، نظّم إصداراتها، وتابع النشر والتفعيل من مكان واحد.</p>
                    </div>
                    <Link href="/admin/academy/tools/new" className={styles.primaryBtn}>
                        <i className="fas fa-plus" aria-hidden="true" /> إضافة أداة جديدة
                    </Link>
                </section>

                {notice && <div role="status" className={styles.successMessage}>{notice}</div>}
                {error && <div role="alert" className={styles.errorMessage}>{error}</div>}

                <section className={styles.stats} aria-label="إحصائيات الأدوات">
                    {[
                        { label: "إجمالي الأدوات", value: data?.stats.total ?? 0, icon: "fa-toolbox" },
                        { label: "منشورة", value: data?.stats.published ?? 0, icon: "fa-circle-check" },
                        { label: "مسودات", value: data?.stats.draft ?? 0, icon: "fa-file-pen" },
                        { label: "مؤرشفة", value: data?.stats.archived ?? 0, icon: "fa-box-archive" },
                    ].map((item) => (
                        <article className={styles.statCard} key={item.label}>
                            <div>
                                <span className={styles.statLabel}>{item.label}</span>
                                <strong className={styles.statValue}>{item.value}</strong>
                            </div>
                            <span className={styles.statIcon}><i className={`fas ${item.icon}`} aria-hidden="true" /></span>
                        </article>
                    ))}
                </section>

                <section className={styles.filterCard} aria-label="بحث وتصفية الأدوات">
                    <form className={styles.filterForm} onSubmit={(event) => {
                        event.preventDefault();
                        setPage(1);
                        setSearch(draftSearch.trim());
                    }}>
                        <div className={styles.searchGroup}>
                            <i className="fas fa-magnifying-glass" aria-hidden="true" />
                            <input
                                aria-label="البحث في الأدوات"
                                placeholder="ابحث باسم الأداة أو الـ slug أو الفئة..."
                                value={draftSearch}
                                onChange={(event) => setDraftSearch(event.target.value)}
                            />
                            <button type="submit" disabled={loading}>بحث</button>
                        </div>
                        <select
                            className={styles.statusSelect}
                            aria-label="تصفية حسب الحالة"
                            value={status}
                            onChange={(event) => { setStatus(event.target.value as StatusFilter); setPage(1); }}
                        >
                            <option value="all">جميع الحالات</option>
                            <option value="published">منشورة</option>
                            <option value="draft">مسودة</option>
                            <option value="archived">مؤرشفة</option>
                        </select>
                        <button type="button" className={styles.resetBtn} onClick={resetFilters}>
                            <i className="fas fa-arrow-rotate-left" aria-hidden="true" /> مسح الفلاتر
                        </button>
                    </form>
                </section>

                <section className={styles.listCard} aria-label="قائمة الأدوات">
                    <div className={styles.listHeader}>
                        <div>
                            <h2>الأدوات المسجلة</h2>
                            <p>عرض وإدارة محتوى الأدوات وحالة النشر والتفعيل.</p>
                        </div>
                        <span className={styles.resultsBadge}>{totalMatching} أداة</span>
                    </div>

                    {loading ? (
                        <div className={styles.stateWrap}><LoadingState message="جارٍ تحميل الأدوات..." /></div>
                    ) : !data?.tools.length ? (
                        <div className={styles.stateWrap}>
                            <EmptyState title="لا توجد أدوات مطابقة" description="جرّب تغيير البحث أو التصفية، أو أضف أداة جديدة." icon="fa-toolbox" />
                        </div>
                    ) : (
                        <>
                            <div className={styles.desktopTableWrap}>
                                <table className={styles.table}>
                                    <thead><tr>
                                        <th scope="col">الأداة</th>
                                        <th scope="col">الحالة</th>
                                        <th scope="col">الإصدار</th>
                                        <th scope="col">التفعيل</th>
                                        <th scope="col">الترتيب</th>
                                        <th scope="col">الإجراءات</th>
                                    </tr></thead>
                                    <tbody>
                                        {data.tools.map((tool) => {
                                            const p = presentTool(tool);
                                            return (
                                                <tr key={tool.uuid}>
                                                    <td>
                                                        <div className={styles.toolCell}>
                                                            <span className={styles.toolSymbol}><i className="fas fa-cube" aria-hidden="true" /></span>
                                                            <div className={styles.toolDetails}>
                                                                <strong>{p.name}</strong>
                                                                {p.subtitle && <span dir="auto">{p.subtitle}</span>}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td><span className={`${styles.statusBadge} ${p.status === "published" ? styles.isPublished : p.status === "draft" ? styles.isDraft : styles.isArchived}`}>{statusText(p.status)}</span></td>
                                                    <td>
                                                        <span className={styles.versionText} dir="ltr">{p.version}</span>
                                                        {p.versionsCount != null && <span className={styles.subtle}>{p.versionsCount} إصدار</span>}
                                                    </td>
                                                    <td><span className={styles.providerBadge} dir="auto">{providerText(p.provider)}</span></td>
                                                    <td><span className={styles.orderBadge}>{p.order}</span></td>
                                                    <td className={styles.actionsCell}>{toolActions(tool)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <div className={styles.mobileCards}>
                                {data.tools.map((tool) => {
                                    const p = presentTool(tool);
                                    return (
                                        <article className={styles.mobileCard} key={tool.uuid}>
                                            <div className={styles.mobileCardTop}>
                                                <span className={styles.toolSymbol}><i className="fas fa-cube" aria-hidden="true" /></span>
                                                <div className={styles.toolDetails}>
                                                    <strong>{p.name}</strong>
                                                    {p.subtitle && <span dir="auto">{p.subtitle}</span>}
                                                </div>
                                                <span className={`${styles.statusBadge} ${p.status === "published" ? styles.isPublished : p.status === "draft" ? styles.isDraft : styles.isArchived}`}>{statusText(p.status)}</span>
                                            </div>
                                            <div className={styles.mobileMeta}>
                                                <span>التفعيل: {providerText(p.provider)}</span>
                                                <span>الإصدار: <b dir="ltr">{p.version}</b></span>
                                                <span>الترتيب: {p.order}</span>
                                            </div>
                                            {toolActions(tool)}
                                        </article>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    <div className={styles.listFooter}>
                        <div className={styles.pageSize}>
                            <label htmlFor="tools-per-page">عدد الصفوف</label>
                            <select id="tools-per-page" value={perPage} onChange={(event) => { setPerPage(Number(event.target.value)); setPage(1); }}>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>
                        </div>
                        <nav className={styles.pagination} aria-label="التنقل بين صفحات الأدوات">
                            <button type="button" disabled={loading || currentPage <= 1} onClick={() => setPage((old) => Math.max(1, old - 1))}>السابق</button>
                            <span>صفحة {currentPage} من {lastPage}</span>
                            <button type="button" disabled={loading || currentPage >= lastPage} onClick={() => setPage((old) => Math.min(lastPage, old + 1))}>التالي</button>
                        </nav>
                    </div>
                </section>
            </PageShell>
            <Footer />
        </main>
    );
}
