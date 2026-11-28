import { useCallback, useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Target,
  Users,
} from "lucide-react";

type Period = 7 | 30 | 90;
type CountRow = { name: string; leads: number };
type DailyRow = { date: string; leads: number };
type AnalyticsResponse = {
  periodDays: number;
  generatedAt: string;
  summary: {
    leads: number;
    allTimeLeads: number;
    new: number;
    contacted: number;
    qualified: number;
    closed: number;
  };
  daily: DailyRow[];
  sources: CountRow[];
  campaigns: CountRow[];
  utmSources: CountRow[];
  dataLimitations?: { dailyRowsCapped?: boolean; note?: string };
};

const numberFormat = new Intl.NumberFormat("ar-EG");

function MetricCard({
  title,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  value: number;
  detail: string;
  icon: typeof Users;
  tone: "purple" | "blue" | "green" | "amber";
}) {
  const tones = {
    purple: "bg-[#EEF2F6] text-[#1765A8]",
    blue: "bg-[#EAF3FF] text-[#245A9B]",
    green: "bg-[#EAF8F0] text-[#16794B]",
    amber: "bg-[#FFF4E8] text-[#A65B16]",
  };
  return (
    <article className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={21} />
        </div>
        <span className="rounded-full bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-semibold text-[#52657E]">{detail}</span>
      </div>
      <p className="mt-4 text-sm font-semibold text-[#625D78]">{title}</p>
      <p className="mt-1 text-3xl font-black tabular-nums text-[#071D49]">{numberFormat.format(value)}</p>
    </article>
  );
}

function Breakdown({ title, rows, empty, maxRows = 6 }: { title: string; rows: CountRow[]; empty: string; maxRows?: number }) {
  const max = Math.max(1, ...rows.map((row) => row.leads));
  return (
    <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm">
      <h3 className="text-base font-black text-[#071D49]">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#F7F8FA] p-4 text-sm text-[#77738D]">{empty}</p>
      ) : (
        <div className="mt-5 space-y-4">
          {rows.slice(0, maxRows).map((row, index) => (
            <div key={`${row.name}-${index}`}>
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-semibold text-[#071D49]">{row.name}</span>
                <span className="shrink-0 font-bold tabular-nums text-[#071D49]">{numberFormat.format(row.leads)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#EFEDF6]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#1765A8] to-[#8C83D8]" style={{ width: `${Math.max(2, (row.leads / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MarketingAnalyticsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { direction, t } = useI18n();
  const [period, setPeriod] = useState<Period>(30);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const apiBase = useMemo(() => {
    const configured = import.meta.env.VITE_API_URL as string | undefined;
    if (configured?.trim()) return configured.trim().replace(/\/$/, "");
    if (typeof window !== "undefined") return `${window.location.protocol}//${window.location.hostname}:4000`;
    return "";
  }, []);

  const loadAnalytics = useCallback(async (showRefresh = false) => {
    const token = sessionStorage.getItem("basma_admin_token") || "";
    if (!token) {
      setError(t("سجّل الدخول من حساب مسؤول التسويق أولًا.", "Sign in with the marketing administrator account first."));
      setData(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    showRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/admin/marketing/analytics?days=${period}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("basma_admin_token");
        throw new Error(t("انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.", "Your session expired. Please sign in again."));
      }
      if (!response.ok) throw new Error(result.message || t("تعذر تحميل التحليلات.", "Could not load analytics."));
      setData(result as AnalyticsResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("حدث خطأ أثناء تحميل البيانات.", "An error occurred while loading data."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiBase, period, t]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const maxDaily = Math.max(1, ...(data?.daily || []).map((item) => item.leads));
  const statusRows = data ? [
    { label: t("جديد", "New"), value: data.summary.new, color: "bg-[#1765A8]" },
    { label: t("تم التواصل", "Contacted"), value: data.summary.contacted, color: "bg-[#3B82B8]" },
    { label: t("مؤهل", "Qualified"), value: data.summary.qualified, color: "bg-[#26966A]" },
    { label: t("مغلق", "Closed"), value: data.summary.closed, color: "bg-[#C58A3B]" },
  ] : [];
  const statusTotal = Math.max(1, ...statusRows.map((row) => row.value), data?.summary.leads || 0);

  function downloadCsv() {
    if (!data) return;
    const rows = [
      ["date", "leads"],
      ...data.daily.map((item) => [item.date, String(item.leads)]),
      [],
      ["source", "leads"],
      ...data.sources.map((item) => [item.name, String(item.leads)]),
      [],
      ["campaign", "leads"],
      ...data.campaigns.map((item) => [item.name, String(item.leads)]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `basma-marketing-${period}-days.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div dir={direction} className={embedded ? "w-full text-[#071D49]" : "min-h-screen bg-[#F7F8FA] text-[#071D49]"}>
      {!embedded && <Navbar />}
      <main className={embedded ? "w-full" : "mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10"}>
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#071D49] via-[#071D49] to-[#1765A8] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.18em] text-[#A6A9AE]">BASMA MARKETING INTELLIGENCE</p>
              <h1 className="mt-2 text-2xl font-black sm:text-3xl">{t("تحليلات الأداء التسويقي", "Marketing Performance Analytics")}</h1>
              <p className="mt-3 text-sm leading-7 text-white/80">{t("تابع استفسارات العملاء ومصادر الوصول والحملات المسجلة على موقع بصمة مستقبل.", "Track saved inquiries, acquisition sources, and attributed campaigns across Basma's website.")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={downloadCsv} disabled={!data} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50">
                <ArrowDownToLine size={17} /> {t("تصدير CSV", "Export CSV")}
              </button>
              <button type="button" onClick={() => void loadAnalytics(true)} disabled={loading || refreshing} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#071D49] transition hover:bg-[#EEF2F6] disabled:opacity-60">
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> {t("تحديث", "Refresh")}
              </button>
            </div>
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#071D49]"><CalendarDays size={18} className="text-[#1765A8]" />{t("الفترة الزمنية", "Reporting period")}</div>
          <div className="flex rounded-xl border border-[#E3E0EF] bg-white p-1 shadow-sm">
            {([7, 30, 90] as Period[]).map((days) => (
              <button key={days} type="button" onClick={() => setPeriod(days)} className={`rounded-lg px-4 py-2 text-sm font-bold transition ${period === days ? "bg-[#071D49] text-white shadow-sm" : "text-[#52657E] hover:bg-[#F3F1FA]"}`}>
                {days} {t("يوم", "days")}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1"><p>{error}</p><button type="button" onClick={() => void loadAnalytics(true)} className="mt-2 font-bold underline">{t("إعادة المحاولة", "Try again")}</button></div>
          </div>
        )}

        {loading ? (
          <div className="mt-8 flex min-h-56 items-center justify-center rounded-2xl border border-[#E5EAF0] bg-white text-sm font-semibold text-[#52657E]"><RefreshCw size={19} className="me-2 animate-spin" />{t("جارٍ تحميل بيانات التسويق...", "Loading marketing data...")}</div>
        ) : data ? (
          <>
            <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard title={t("العملاء المحتملون خلال الفترة", "Leads in period")} value={data.summary.leads} detail={t(`${period} يوم`, `${period} days`)} icon={Users} tone="purple" />
              <MetricCard title={t("إجمالي العملاء منذ بداية النظام", "All-time leads")} value={data.summary.allTimeLeads} detail={t("كل الفترات", "All time")} icon={Activity} tone="blue" />
              <MetricCard title={t("العملاء المؤهلون", "Qualified leads")} value={data.summary.qualified} detail={t("بحالة مؤهل", "Qualified status")} icon={Target} tone="green" />
              <MetricCard title={t("العملاء المغلقون", "Closed leads")} value={data.summary.closed} detail={t("بحالة مغلق", "Closed status")} icon={CheckCircle2} tone="amber" />
            </section>

            <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.75fr)]">
              <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="text-lg font-black text-[#071D49]">{t("حركة العملاء يوميًا", "Daily lead activity")}</h2><p className="mt-1 text-xs text-[#77738D]">{t("عدد الاستفسارات المحفوظة في كل يوم.", "Number of inquiries saved each day.")}</p></div>
                  <span className="rounded-lg bg-[#EEF2F6] px-3 py-1.5 text-xs font-bold text-[#1765A8]">{t("استفسارات الموقع", "Website inquiries")}</span>
                </div>
                <div className="mt-6 flex h-52 items-end gap-1.5 overflow-x-auto pb-1 sm:gap-2">
                  {(data.daily || []).map((item) => (
                    <div key={item.date} title={`${item.date}: ${item.leads}`} className="group flex h-full min-w-[9px] flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[10px] font-bold text-[#1765A8] opacity-0 transition group-hover:opacity-100">{item.leads}</span>
                      <div className="w-full min-w-[7px] rounded-t-md bg-gradient-to-t from-[#1765A8] to-[#A49DEB] transition group-hover:from-[#071D49]" style={{ height: `${Math.max(3, (item.leads / maxDaily) * 100)}%` }} />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-[#8A86A0]"><span>{data.daily[0]?.date || ""}</span><span>{data.daily[data.daily.length - 1]?.date || ""}</span></div>
              </div>

              <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-2"><BarChart3 size={19} className="text-[#1765A8]" /><h2 className="text-lg font-black text-[#071D49]">{t("حالة العملاء", "Lead status")}</h2></div>
                <div className="mt-6 space-y-5">
                  {statusRows.map((row) => (
                    <div key={row.label}>
                      <div className="mb-2 flex justify-between gap-3 text-sm"><span className="font-semibold text-[#514D68]">{row.label}</span><strong className="tabular-nums text-[#071D49]">{numberFormat.format(row.value)}</strong></div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#EFEDF6]"><div className={`h-full rounded-full ${row.color}`} style={{ width: `${(row.value / statusTotal) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="mt-5 grid gap-5 lg:grid-cols-3">
              <Breakdown title={t("مصادر العملاء", "Lead sources")} rows={data.sources || []} empty={t("لا توجد بيانات مصادر في هذه الفترة.", "No source data for this period.")} />
              <Breakdown title={t("الحملات التسويقية", "Marketing campaigns")} rows={data.campaigns || []} empty={t("لا توجد حملات UTM مسجلة بعد.", "No UTM campaigns recorded yet.")} />
              <Breakdown title={t("مصادر UTM", "UTM sources")} rows={data.utmSources || []} empty={t("لا توجد مصادر UTM مسجلة بعد.", "No UTM sources recorded yet.")} />
            </section>

            <div className="mt-5 rounded-2xl border border-[#EEF2F6] bg-[#EEF2F6] p-4 text-sm leading-6 text-[#071D49]">
              <div className="flex items-start gap-2"><Clock3 size={18} className="mt-0.5 shrink-0 text-[#1765A8]" /><div><p className="font-black">{t("حدود البيانات", "Data coverage")}</p><p className="mt-1">{data.dataLimitations?.note || t("هذه الأرقام مبنية على استفسارات الموقع المحفوظة وبيانات الإسناد المتاحة فقط.", "These metrics are based only on saved website inquiries and available attribution fields.")}</p>{data.dataLimitations?.dailyRowsCapped && <p className="mt-1 font-bold">{t("تنبيه: تم الوصول إلى حد سجلات الرسم اليومي.", "Notice: The daily chart reached its record limit.")}</p>}</div></div>
            </div>
            <p className="mt-3 text-end text-[11px] text-[#8A86A0]">{t("آخر تحديث", "Last updated")}: {new Date(data.generatedAt).toLocaleString(direction === "rtl" ? "ar-EG" : "en-US")}</p>
          </>
        ) : null}
      </main>
      {!embedded && <Footer />}
    </div>
  );
}
