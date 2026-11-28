import { useCallback, useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import MarketingAnalyticsPage from "./MarketingAnalyticsPage";
import {
  Send,
  ShieldCheck,
  Settings2,
  Image as ImageIcon,
  Link2,
  CheckCircle2,
  AlertCircle,
  Copy,
  LogOut,
  Eye,
  RefreshCw,
  MessageCircle,
  Activity,
  Eye as EyeIcon,
  Users,
  MousePointerClick,
  Globe2,
} from "lucide-react";

const platforms = [
  { name: "Facebook", description: "النشر على صفحة الشركة", color: "#1877F2" },
  { name: "Instagram", description: "النشر على الحساب الاحترافي", color: "#C13584" },
  { name: "WhatsApp", description: "رسائل WhatsApp Business", color: "#25D366" },
  { name: "Telegram", description: "الإرسال إلى قناة الشركة", color: "#229ED9" },
] as const;

type Platform = (typeof platforms)[number]["name"];

function isValidHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function StatusMessage({
  message,
  isError,
}: {
  message: string;
  isError: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm leading-6 ${
        isError
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {isError ? (
        <AlertCircle size={18} className="mt-1 shrink-0" />
      ) : (
        <CheckCircle2 size={18} className="mt-1 shrink-0" />
      )}
      <span className="break-words">{message}</span>
    </div>
  );
}


type TrackingSource = { source: string; sessions: number };
type TrackingResponse = {
  days: number;
  sessions: number;
  events: number;
  pageViews: number;
  trackedLeads: number;
  activeVisitors: number;
  activeWindowMinutes?: number;
  journey?: { sessions: number; pageViews: number; viewContents: number; contacts: number; formStarts: number; ctaClicks: number; leads: number };
  topPages?: { pageUrl: string; views: number }[];
  conversion?: { sessionsWithLeads: number; rate: number };
  topContent?: { entityType: string; entityId: string; title: string | null; views: number }[];
  topExitPages?: { pageUrl: string; exits: number }[];
  sources: TrackingSource[];
};

function MarketingTrackingPanel() {
  const { t } = useI18n();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<TrackingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const apiBase = (() => {
    const configured = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
    if (configured) return configured.replace(/\/$/, "");
    if (typeof window !== "undefined") return `${window.location.protocol}//${window.location.hostname}:4000`;
    return "";
  })();

  const load = useCallback(async (refresh = false) => {
    const token = sessionStorage.getItem("basma_admin_token") || "";
    if (!token) {
      setError(t("سجّل الدخول كمسؤول أولًا لعرض بيانات التتبع.", "Sign in as an administrator to view tracking data."));
      setData(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/admin/marketing/tracking?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("basma_admin_token");
        throw new Error(t("انتهت صلاحية جلسة الأدمن. سجّل الدخول مرة أخرى.", "Admin session expired. Please sign in again."));
      }
      if (!response.ok) throw new Error(result.message || t("تعذر تحميل بيانات Tracking.", "Could not load tracking data."));
      setData(result as TrackingResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("حدث خطأ أثناء تحميل التتبع.", "Tracking data could not be loaded."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiBase, days, t]);

  useEffect(() => {
    void load();
    const poll = window.setInterval(() => { void load(true); }, 30 * 1000);
    return () => window.clearInterval(poll);
  }, [load]);

  const metrics = [
    { label: t("الجلسات", "Sessions"), value: data?.sessions ?? 0, icon: Users, color: "bg-[#EEF2F6] text-[#1765A8]" },
    { label: t("مشاهدات الصفحات", "Page views"), value: data?.pageViews ?? 0, icon: EyeIcon, color: "bg-[#EAF3FF] text-[#245A9B]" },
    { label: t("كل الأحداث", "All events"), value: data?.events ?? 0, icon: Activity, color: "bg-[#EAF8F0] text-[#16794B]" },
    { label: t("أحداث Lead", "Tracked leads"), value: data?.trackedLeads ?? 0, icon: MousePointerClick, color: "bg-[#FFF4E8] text-[#A65B16]" },
    { label: t("متواجدون الآن", "Visitors online now"), value: data?.activeVisitors ?? 0, icon: Globe2, color: "bg-[#EAF8F0] text-[#16794B]" },
  ];

  return (
    <section className="mt-5 rounded-3xl border border-[#DCE4ED] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2"><Activity size={20} className="text-[#1765A8]" /><h2 className="text-lg font-black">{t("متابعة Tracking للموقع", "Website tracking overview")}</h2></div>
          <p className="mt-1 text-sm leading-6 text-[#77738D]">{t("بيانات الزيارات والأحداث المسجلة داخليًا ومصادر الجلسات.", "First-party visits, recorded events, and session acquisition sources.")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#E3E0EF] bg-[#F9F8FD] p-1">
            {([7, 30, 90] as const).map((value) => (
              <button key={value} type="button" onClick={() => setDays(value)} className={`rounded-lg px-3 py-2 text-xs font-bold ${days === value ? "bg-[#071D49] text-white" : "text-[#52657E] hover:bg-white"}`}>{value} {t("يوم", "days")}</button>
            ))}
          </div>
          <button type="button" onClick={() => void load(true)} disabled={loading || refreshing} className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4ED] px-3 py-2 text-sm font-bold text-[#1765A8] hover:bg-[#F7F8FA] disabled:opacity-50">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""}/>{t("تحديث", "Refresh")}
          </button>
        </div>
      </div>

      {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {loading ? (
        <div className="mt-5 flex min-h-32 items-center justify-center gap-2 text-sm text-[#77738D]"><RefreshCw size={17} className="animate-spin"/>{t("جارٍ تحميل بيانات Tracking...", "Loading tracking data...")}</div>
      ) : data ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return <article key={metric.label} className="rounded-2xl border border-[#E5EAF0] p-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.color}`}><Icon size={20}/></div>
                <p className="mt-3 text-xs font-semibold text-[#77738D]">{metric.label}</p>
                <p className="mt-1 text-2xl font-black tabular-nums text-[#071D49]">{new Intl.NumberFormat("ar-EG").format(metric.value)}</p>
              </article>;
            })}
          </div>
          <p className="mt-2 text-xs text-[#77738D]">{t("المتواجدون الآن = جلسات أرسلت نشاطًا خلال آخر 5 دقائق. يتم تحديث العدد تلقائيًا كل 30 ثانية.", "Visitors online now = sessions active within the last 5 minutes. This count refreshes every 30 seconds.")}</p>
          {(() => {
            const sessions = Math.max(0, data.sessions || 0);
            const pageViews = Math.max(0, data.pageViews || 0);
            const events = Math.max(0, data.events || 0);
            const trackedLeads = Math.max(0, data.trackedLeads || 0);
            const viewsPerSession = sessions ? pageViews / sessions : 0;
            const leadRate = sessions ? (trackedLeads / sessions) * 100 : 0;
            const uniqueLeadSessions = data.conversion?.sessionsWithLeads ?? 0;
            const uniqueSessionConversionRate = data.conversion?.rate ?? 0;
            const eventsPerSession = sessions ? events / sessions : 0;
            const topSource = [...(data.sources || [])].sort((a, b) => b.sessions - a.sessions)[0];
            const sourceShare = topSource && sessions ? (topSource.sessions / sessions) * 100 : 0;
            const insights: { title: string; body: string; tone: "purple" | "green" | "amber" }[] = [];
            if (!sessions) {
              insights.push({ title: t("ابدأ جمع بيانات كافية", "Start collecting traffic data"), body: t("لا توجد جلسات مسجلة في الفترة المختارة؛ تأكد من تثبيت Tracking على صفحات الموقع واختبر زيارة جديدة.", "No sessions were recorded in this period. Verify the tracking script on site pages and test a fresh visit."), tone: "amber" });
            } else {
              if (!trackedLeads) insights.push({ title: t("فرصة لتحسين تحويل الزوار", "Lead conversion opportunity"), body: t("تم تسجيل زيارات دون أحداث Lead. راجع ظهور نماذج التواصل وأزرار الاتصال، وتأكد من إطلاق حدث Lead بعد نجاح إرسال النموذج فقط.", "Visits were recorded but no Lead events. Review inquiry forms and contact buttons, and fire Lead only after a successful submission."), tone: "amber" });
              else insights.push({ title: t("قياس تحويل الزيارات", "Traffic-to-lead measurement"), body: t(`معدل أحداث Lead إلى الجلسات ${leadRate.toFixed(1)}%. قارنه بالفترات التالية بعد تجميع بيانات أكثر، ولا تعتبره نسبة أشخاص فريدة.`, `Tracked Lead events are ${leadRate.toFixed(1)}% of sessions. Compare over time as more data accumulates; this is not a unique-person conversion rate.`), tone: "green" });
              if (viewsPerSession < 1.5) insights.push({ title: t("عمّق استكشاف العقارات", "Encourage deeper property discovery"), body: t("متوسط مشاهدات الصفحات لكل جلسة منخفض نسبيًا. جرّب روابط العقارات المشابهة ومشروعات مقترحة وعبارات دعوة واضحة داخل صفحة العقار.", "Pages per session is relatively low. Test related-property links, recommended projects, and clearer calls to action on property pages."), tone: "purple" });
              else insights.push({ title: t("اهتمام بالتصفح", "Browsing engagement"), body: t(`المتوسط ${viewsPerSession.toFixed(1)} مشاهدة صفحة لكل جلسة. أبرز العقارات والمشروعات الأكثر مشاهدة في الحملات التالية.`, `${viewsPerSession.toFixed(1)} page views per session on average. Feature the most-viewed properties and projects in upcoming campaigns.`), tone: "green" });
              if (topSource && sourceShare >= 60) insights.push({ title: t("اعتماد مرتفع على مصدر واحد", "Traffic source concentration"), body: t(`مصدر ${topSource.source} يمثل نحو ${sourceShare.toFixed(0)}% من الجلسات المسجلة. اختبر مصدرًا إضافيًا لتقليل الاعتماد على قناة واحدة.`, `${topSource.source} accounts for about ${sourceShare.toFixed(0)}% of recorded sessions. Test another acquisition channel to reduce dependence on one source.`), tone: "amber" });
              else if (topSource) insights.push({ title: t("نوّع القنوات مع قياس الجودة", "Diversify while measuring quality"), body: t(`المصدر الأعلى حاليًا هو ${topSource.source}. قارن جودة العملاء الناتجين من كل مصدر، وليس حجم الزيارات فقط.`, `${topSource.source} is currently the largest recorded source. Compare lead quality by source, not traffic volume alone.`), tone: "purple" });
            }
            const toneClass = { purple: "border-[#EEF2F6] bg-[#F7F5FF]", green: "border-[#D7F0E2] bg-[#F1FAF5]", amber: "border-[#F6E4CC] bg-[#FFFAF3]" };
            return <>
              <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)]">
                <section className="rounded-2xl border border-[#E5EAF0] bg-gradient-to-br from-white to-[#F8F7FF] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold tracking-wider text-[#77738D]">BASMA INSIGHT ENGINE</p><h3 className="mt-1 text-lg font-black text-[#071D49]">{t("قراءة ذكية للأداء", "Performance intelligence")}</h3></div><span className="rounded-full bg-[#EEF2F6] px-3 py-1 text-xs font-bold text-[#1765A8]">{t(`${days} يوم`, `${days} days`)}</span></div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-white p-3 shadow-sm"><p className="text-xs text-[#77738D]">{t("مشاهدة / جلسة", "Views / session")}</p><p className="mt-1 text-2xl font-black text-[#071D49]">{viewsPerSession.toFixed(1)}</p><p className="mt-1 text-[11px] text-[#8A86A0]">{t("عمق التصفح", "Browsing depth")}</p></div>
                    <div className="rounded-xl bg-white p-3 shadow-sm"><p className="text-xs text-[#77738D]">{t("معدل تحويل الجلسات", "Session conversion rate")}</p><p className="mt-1 text-2xl font-black text-[#071D49]">{uniqueSessionConversionRate.toFixed(1)}%</p><p className="mt-1 text-[11px] text-[#8A86A0]">{t(`${uniqueLeadSessions} جلسة أرسلت Lead`, `${uniqueLeadSessions} sessions generated a Lead`)}</p></div>
                    <div className="rounded-xl bg-white p-3 shadow-sm"><p className="text-xs text-[#77738D]">{t("أحداث / جلسة", "Events / session")}</p><p className="mt-1 text-2xl font-black text-[#071D49]">{eventsPerSession.toFixed(1)}</p><p className="mt-1 text-[11px] text-[#8A86A0]">{t("مستوى التفاعل المسجل", "Recorded interaction level")}</p></div>
                  </div>
                  <div className="mt-5"><div className="mb-2 flex items-center justify-between text-xs font-bold text-[#514D68]"><span>{t("رحلة التحويل المقاسة", "Measured conversion journey")}</span><span>{t("أحداث وليست أشخاصًا", "Events, not people")}</span></div>
                    <div className="grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-[#EEF2F6] p-3"><p className="text-[11px] text-[#52657E]">{t("جلسات", "Sessions")}</p><p className="mt-1 text-xl font-black text-[#071D49]">{sessions.toLocaleString("ar-EG")}</p></div><div className="rounded-xl bg-[#EAF3FF] p-3"><p className="text-[11px] text-[#245A9B]">{t("مشاهدات", "Page views")}</p><p className="mt-1 text-xl font-black text-[#245A9B]">{pageViews.toLocaleString("ar-EG")}</p></div><div className="rounded-xl bg-[#EAF8F0] p-3"><p className="text-[11px] text-[#16794B]">{t("أحداث Lead", "Lead events")}</p><p className="mt-1 text-xl font-black text-[#16794B]">{trackedLeads.toLocaleString("ar-EG")}</p></div></div>
                  </div>
                </section>
                <section className="rounded-2xl border border-[#E5EAF0] bg-white p-4 sm:p-5"><div className="flex items-center gap-2"><Activity size={19} className="text-[#1765A8]"/><h3 className="text-lg font-black text-[#071D49]">{t("توصيات لفريق التسويق", "Marketing action plan")}</h3></div><p className="mt-1 text-xs text-[#8A86A0]">{t("اقتراحات آلية مبنية على بيانات الفترة المختارة.", "Automated suggestions based on the selected period.")}</p><div className="mt-4 space-y-3">{insights.map((item, index) => <article key={`${item.title}-${index}`} className={`rounded-xl border p-3 ${toneClass[item.tone]}`}><h4 className="text-sm font-extrabold text-[#071D49]">{index + 1}. {item.title}</h4><p className="mt-1 text-xs leading-6 text-[#625D78]">{item.body}</p></article>)}</div></section>
              </div>
            </>;
          })()}
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#E5EAF0] bg-gradient-to-br from-white to-[#F8F7FF] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold tracking-wider text-[#77738D]">CUSTOMER JOURNEY</p><h3 className="mt-1 text-lg font-black text-[#071D49]">{t("رحلة العميل", "Customer journey")}</h3></div><span className="rounded-full bg-[#EEF2F6] px-3 py-1 text-xs font-bold text-[#1765A8]">{t(`${days} يوم`, `${days} days`)}</span></div>
              <p className="mt-1 text-xs leading-5 text-[#77738D]">{t("تسلسل التفاعل المسجل على مستوى الأحداث، وليس تتبعًا لهوية أشخاص بعينهم.", "Recorded interaction stages aggregated across events, not identity-level person tracking.")}</p>
              {(() => {
                const j = data.journey || { sessions: data.sessions, pageViews: data.pageViews, viewContents: 0, contacts: 0, formStarts: 0, ctaClicks: 0, leads: data.trackedLeads };
                const steps = [
                  { label: t("جلسات الموقع", "Website sessions"), value: j.sessions, color: "bg-[#1765A8]" },
                  { label: t("مشاهدة تفاصيل المحتوى", "Content views"), value: j.viewContents, color: "bg-[#6C8EDB]" },
                  { label: t("بدء التواصل", "Contact actions"), value: j.contacts + j.ctaClicks, color: "bg-[#D69A48]" },
                  { label: t("بدء النموذج", "Form starts"), value: j.formStarts, color: "bg-[#A58BE8]" },
                  { label: t("إرسال Lead بنجاح", "Lead events"), value: j.leads, color: "bg-[#27966A]" },
                ];
                const max = Math.max(1, ...steps.map(x => x.value));
                return <div className="mt-5 space-y-4">{steps.map((step, index) => <div key={step.label}><div className="mb-1 flex items-center justify-between gap-3 text-xs"><span className="font-bold text-[#514D68]">{index + 1}. {step.label}</span><strong className="tabular-nums text-[#071D49]">{step.value.toLocaleString("ar-EG")}</strong></div><div className="h-3 overflow-hidden rounded-full bg-[#EEF2F6]"><div className={`h-full rounded-full ${step.color}`} style={{ width: `${Math.min(100, (step.value / max) * 100)}%` }} /></div></div>)}</div>;
              })()}
              <p className="mt-4 rounded-xl border border-[#E5EAF0] bg-white p-3 text-[11px] leading-5 text-[#77738D]">{t("ملاحظة: المراحل أحداث مستقلة وقد تتكرر داخل الجلسة الواحدة؛ لا تجمعها باعتبارها أشخاصًا فريدين. مرحلة بدء النموذج وCTA تحتاج إطلاق الأحداث من الواجهة في المواضع المناسبة.", "Note: stages are independent events and may repeat within one session; do not interpret them as unique people. Form-start and CTA stages require frontend instrumentation at the relevant interactions.")}</p>
            </section>
            <section className="rounded-2xl border border-[#E5EAF0] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2"><EyeIcon size={19} className="text-[#1765A8]"/><h3 className="text-lg font-black text-[#071D49]">{t("أكثر الصفحات مشاهدة", "Top viewed pages")}</h3></div>
              <p className="mt-1 text-xs text-[#8A86A0]">{t("ترتيب الصفحات حسب أحداث PageView المسجلة.", "Pages ranked by recorded PageView events.")}</p>
              {data.topPages?.length ? <div className="mt-4 space-y-3">{data.topPages.map((page, index) => { const max = Math.max(1, ...data.topPages!.map(x => x.views)); let label = page.pageUrl; try { const u = new URL(page.pageUrl); label = u.pathname || "/"; } catch { /* keep raw URL */ } return <div key={`${page.pageUrl}-${index}`}><div className="mb-1 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate font-semibold text-[#514D68]" dir="ltr">{label}</span><strong className="shrink-0 tabular-nums text-[#071D49]">{page.views.toLocaleString("ar-EG")}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#EEF2F6]"><div className="h-full rounded-full bg-[#1765A8]" style={{ width: `${Math.min(100, page.views / max * 100)}%` }} /></div></div>; })}</div> : <p className="mt-4 rounded-xl bg-[#F7F8FA] p-4 text-sm text-[#77738D]">{t("لا توجد صفحات مسجلة بعد. ستظهر هنا بعد تسجيل أحداث PageView.", "No page paths recorded yet. They will appear after PageView events are collected.")}</p>}
            </section>
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#E5EAF0] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2"><EyeIcon size={19} className="text-[#1765A8]"/><h3 className="text-lg font-black text-[#071D49]">{t("أكثر العقارات والمشروعات مشاهدة", "Most viewed properties & projects")}</h3></div>
              <p className="mt-1 text-xs text-[#8A86A0]">{t("حسب أحداث ViewContent المرتبطة بمعرّف العقار أو المشروع.", "Based on ViewContent events linked to a property or project ID.")}</p>
              {data.topContent?.length ? <div className="mt-4 space-y-3">{data.topContent.map((item) => <div key={`${item.entityType}-${item.entityId}`} className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F8FA] px-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#071D49]">{item.title || `${item.entityType} #${item.entityId}`}</p><p className="text-[11px] text-[#8A86A0]">{item.entityType === "project" || item.entityType === "PROJECT" ? t("مشروع", "Project") : t("عقار", "Property")}</p></div><strong className="shrink-0 text-sm tabular-nums text-[#071D49]">{item.views.toLocaleString("ar-EG")}</strong></div>)}</div> : <p className="mt-4 rounded-xl bg-[#F7F8FA] p-4 text-sm text-[#77738D]">{t("لا توجد مشاهدات مرتبطة بمعرّفات عقارات أو مشروعات بعد. تأكد من إرسال entityType وentityId مع ViewContent.", "No views linked to property or project IDs yet. Ensure ViewContent sends entityType and entityId.")}</p>}
            </section>
            <section className="rounded-2xl border border-[#E5EAF0] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2"><Activity size={19} className="text-[#1765A8]"/><h3 className="text-lg font-black text-[#071D49]">{t("صفحات الخروج الأكثر شيوعًا", "Most common exit pages")}</h3></div>
              <p className="mt-1 text-xs text-[#8A86A0]">{t("آخر صفحة PageView مسجلة لكل جلسة خلال الفترة المحددة؛ مؤشر تقريبي لصفحة نهاية الزيارة.", "The last recorded PageView per session in the selected period; an approximate visit-ending page.")}</p>
              {data.topExitPages?.length ? <div className="mt-4 space-y-3">{data.topExitPages.map((page, index) => { let label = page.pageUrl; try { const u = new URL(page.pageUrl); label = u.pathname || "/"; } catch { /* keep raw URL */ } return <div key={`${page.pageUrl}-${index}`}><div className="mb-1 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate font-semibold text-[#514D68]" dir="ltr">{label}</span><strong className="shrink-0 tabular-nums text-[#071D49]">{page.exits.toLocaleString("ar-EG")}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#EEF2F6]"><div className="h-full rounded-full bg-[#D69A48]" style={{ width: `${Math.min(100, page.exits / Math.max(1, ...data.topExitPages!.map(x => x.exits)) * 100)}%` }} /></div></div>; })}</div> : <p className="mt-4 rounded-xl bg-[#F7F8FA] p-4 text-sm text-[#77738D]">{t("لا توجد بيانات كافية لتحديد صفحات الخروج بعد.", "Not enough data to identify exit pages yet.")}</p>}
            </section>
          </div>
          <div className="mt-5 rounded-2xl border border-[#E5EAF0] p-4">
            <div className="mb-3 flex items-center gap-2"><Globe2 size={18} className="text-[#1765A8]"/><h3 className="font-extrabold text-[#071D49]">{t("مصادر الزيارات", "Traffic sources")}</h3></div>
            {data.sources?.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {data.sources.map((source, index) => <div key={`${source.source}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F8FA] px-3 py-3 text-sm">
                <span className="truncate font-semibold text-[#514D68]">{source.source || "direct / unknown"}</span>
                <strong className="tabular-nums text-[#071D49]">{new Intl.NumberFormat("ar-EG").format(source.sessions)}</strong>
              </div>)}
            </div> : <p className="text-sm text-[#77738D]">{t("لا توجد مصادر مسجلة في الفترة المحددة.", "No traffic sources recorded for this period.")}</p>}
          </div>
          <p className="mt-3 text-xs leading-5 text-[#8A86A0]">{t("هذه الأرقام من Tracking الداخلي بقاعدة بيانات الموقع. لا تمثل تقارير Meta Ads أو أرقام 8X CRM مباشرة.", "These metrics come from the website's first-party tracking database. They are not Meta Ads reports or direct 8X CRM totals.")}</p>
        </>
      ) : null}
    </section>
  );
}

export default function AdminSocialPublishingPage() {
  const { direction, t } = useI18n();
  const [selected, setSelected] = useState<Platform[]>([]);
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [contentUrl, setContentUrl] = useState("");
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(
    () => sessionStorage.getItem("basma_admin_token") || ""
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPreview, setShowPreview] = useState(true);
  const [previewPlatform, setPreviewPlatform] = useState<Platform>("Facebook");
  const [activeTab, setActiveTab] = useState<"analytics" | "publishing">("analytics");

  const postTemplates = [
    {
      id: "property",
      label: t("إعلان عقار", "Property listing"),
      text: t("🏡 فرصة مميزة لامتلاك وحدتك!\n📍 الموقع: [اكتب المنطقة]\n📐 المساحة: [اكتب المساحة]\n💰 السعر: [اكتب السعر]\n📞 للتفاصيل والمعاينة تواصل معنا الآن.", "🏡 A great opportunity to own your next property!\n📍 Location: [Add location]\n📐 Area: [Add area]\n💰 Price: [Add price]\n📞 Contact us today for details and a viewing."),
    },
    {
      id: "project",
      label: t("إعلان مشروع", "Project launch"),
      text: t("✨ اكتشف مشروع [اسم المشروع]\n📍 الموقع: [المنطقة]\n🏢 وحدات متنوعة تناسب احتياجاتك\n💳 أنظمة سداد مرنة\n📩 ابعتلنا رسالة لمعرفة التفاصيل والحجز.", "✨ Discover [Project name]\n📍 Location: [Area]\n🏢 A range of units to fit your needs\n💳 Flexible payment plans\n📩 Message us for details and reservations."),
    },
    {
      id: "investment",
      label: t("فرصة استثمار", "Investment opportunity"),
      text: t("📈 استثمر في المكان الصح مع بصمة مستقبل.\n📍 [الموقع]\n⭐ [أهم ميزة استثمارية]\n💰 [السعر / نظام السداد]\nتواصل معنا لمساعدتك في اختيار فرصتك القادمة.", "📈 Invest in the right place with Basma Future.\n📍 [Location]\n⭐ [Key investment advantage]\n💰 [Price / payment plan]\nContact us and let our team help you find your next opportunity."),
    },
  ] as const;

  function notify(message: string, error = false) {
    setStatus(message);
    setIsError(error);
  }

  function togglePlatform(platform: Platform) {
    setSelected((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform]
    );
  }

  function toggleAllPlatforms() {
    setSelected((current) =>
      current.length === platforms.length
        ? []
        : platforms.map((platform) => platform.name)
    );
  }

  async function signIn() {
    if (!username.trim() || !password) {
      notify(t("أدخل اسم المستخدم وكلمة المرور.", "Enter your username and password."), true);
      return;
    }

    setBusy(true);
    notify("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.token) {
        throw new Error(
          result.message || t("تعذر تسجيل الدخول. راجع بياناتك.", "Sign-in failed. Check your credentials.")
        );
      }

      sessionStorage.setItem("basma_admin_token", result.token);
      setToken(result.token);
      setPassword("");
      notify(t("تم تسجيل الدخول بنجاح.", "Signed in successfully."));
    } catch (error) {
      notify(
        error instanceof Error ? error.message : t("تعذر الاتصال بالخادم.", "Could not connect to the server."),
        true
      );
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    sessionStorage.removeItem("basma_admin_token");
    setToken("");
    setPassword("");
    setCaption("");
    setImageUrl("");
    setContentUrl("");
    setSelected([]);
    notify(t("تم تسجيل الخروج.", "Signed out."));
  }

  async function publish() {
    if (!caption.trim()) {
      notify(t("اكتب نص المنشور أولًا.", "Enter the post caption first."), true);
      return;
    }
    if (!selected.length) {
      notify(t("اختر منصة واحدة على الأقل.", "Select at least one platform."), true);
      return;
    }
    if (imageUrl.trim() && !isValidHttpsUrl(imageUrl.trim())) {
      notify(t("رابط الصورة يجب أن يبدأ بـ https://", "Image URL must start with https://"), true);
      return;
    }
    if (contentUrl.trim() && !isValidHttpsUrl(contentUrl.trim())) {
      notify(t("رابط العقار يجب أن يبدأ بـ https://", "Property URL must start with https://"), true);
      return;
    }

    setBusy(true);
    notify("");

    try {
      const response = await fetch("/api/social/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          platforms: selected,
          caption: caption.trim(),
          imageUrl: imageUrl.trim(),
          contentUrl: contentUrl.trim(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("basma_admin_token");
        setToken("");
        throw new Error(t("انتهت صلاحية الدخول. سجل الدخول مرة أخرى.", "Session expired. Please sign in again."));
      }
      if (!response.ok) {
        throw new Error(
          result.message || t("لم يتم إرسال المنشور. راجع إعدادات الخادم.", "Post was not sent. Check server configuration.")
        );
      }

      notify(result.message || t("استقبل الخادم طلب النشر.", "The server accepted the publishing request."));
    } catch (error) {
      notify(
        error instanceof Error ? error.message : t("تعذر إرسال المنشور.", "Could not submit the post."),
        true
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      notify(t("تم نسخ نص المنشور.", "Caption copied."));
    } catch {
      notify(t("تعذر النسخ تلقائيًا. انسخ النص يدويًا.", "Could not copy automatically. Copy the text manually."), true);
    }
  }

  const inputClass =
    "mt-2 min-h-12 w-full rounded-xl border border-[#DCE4ED] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1765A8] focus:ring-2 focus:ring-[#A6A9AE]/60";
  const labelClass = "block text-sm font-semibold text-[#071D49]";

  return (
    <div dir={direction} className="min-h-screen bg-[#F7F8FA] text-[#071D49]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071D49] via-[#071D49] to-[#39327D] p-6 text-white shadow-xl sm:p-9">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
              <Send size={27} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#A6A9AE]">BASMA SMART SHARE</p>
              <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">
                {t("مركز التسويق والنشر", "Marketing & Publishing Center")}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                {t(
                  "جهّز محتوى العقارات والمشروعات، واختر منصات النشر، وتابع استجابة الخادم من مكان واحد.",
                  "Prepare property and project content, select platforms, and review the server response in one workspace."
                )}
              </p>
            </div>
          </div>
        </section>

        {!token ? (
          <section className="mx-auto mt-8 max-w-lg rounded-3xl border border-[#DCE4ED] bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2F6] text-[#071D49]">
              <ShieldCheck size={25} />
            </div>
            <h2 className="text-xl font-black">{t("دخول مسؤول التسويق", "Marketing administrator sign-in")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#52657E]">
              {t("سجّل الدخول بحساب الأدمن الذي تم إعداده على الخادم.", "Sign in using the administrator account configured on the server.")}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void signIn();
              }}
            >
              <label className={`${labelClass} mt-5`}>{t("اسم المستخدم", "Username")}</label>
              <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} required />
              <label className={`${labelClass} mt-4`}>{t("كلمة المرور", "Password")}</label>
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} required />
              <button type="submit" disabled={busy} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#071D49] px-5 py-3 font-bold text-white transition hover:bg-[#071D49] disabled:opacity-60">
                {busy && <RefreshCw size={18} className="animate-spin" />}
                {busy ? t("جارٍ التحقق...", "Verifying...") : t("دخول لوحة التسويق", "Sign in")}
              </button>
            </form>
            {status && <StatusMessage message={status} isError={isError} />}
          </section>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">{t("إدارة المنشورات", "Post management")}</h2>
                <p className="mt-1 text-sm text-[#52657E]">{t("أنشئ المنشور وراجعه قبل الإرسال.", "Create and review your post before submission.")}</p>
              </div>
              <button type="button" onClick={signOut} className="flex items-center gap-2 rounded-xl border border-[#DCE4ED] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">
                <LogOut size={17} /> {t("تسجيل الخروج", "Sign out")}
              </button>
            </div>

            <nav aria-label={t("أقسام مركز التسويق", "Marketing center sections")} className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-[#DCE4ED] bg-white p-2 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                aria-pressed={activeTab === "analytics"}
                className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold transition ${activeTab === "analytics" ? "bg-[#071D49] text-white shadow-sm" : "text-[#52657E] hover:bg-[#EEF2F6]"}`}
              >
                {t("نظرة عامة والتحليلات", "Overview & Analytics")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("publishing")}
                aria-pressed={activeTab === "publishing"}
                className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold transition ${activeTab === "publishing" ? "bg-[#071D49] text-white shadow-sm" : "text-[#52657E] hover:bg-[#EEF2F6]"}`}
              >
                {t("إدارة المحتوى والنشر", "Content & Publishing")}
              </button>
            </nav>

            {activeTab === "analytics" ? (
              <div className="mt-5 space-y-5">
                <MarketingTrackingPanel />
                <MarketingAnalyticsPage embedded />
              </div>
            ) : (
              <>
            <section className="mt-5 rounded-2xl border border-[#DCD8F4] bg-gradient-to-r from-[#EEF2F6] to-white p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#071D49] text-white">
                  <ShieldCheck size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-[#071D49]">{t("قياس نتائج التسويق باستخدام Meta Pixel", "Measure marketing results with Meta Pixel")}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#52657E]">
                    {t(
                      "بما أن Meta Pixel مربوط بالموقع، فالخطوة التالية هي التأكد من تسجيل أحداث العقارات والعملاء المحتملين. هذه الصفحة مسؤولة عن تجهيز وإرسال المحتوى؛ أما بيانات الزيارات والتحويلات فتُراجع من إعدادات التتبع والتحليلات.",
                      "Since Meta Pixel is connected to the website, the next step is to verify property and lead events. This page prepares and submits content; visits and conversion data are reviewed through tracking and analytics."
                    )}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["PageView", "ViewContent", "Search", "Lead", "Contact"].map((eventName) => (
                      <span key={eventName} className="rounded-full border border-[#D8D3F0] bg-white px-3 py-1 text-xs font-bold text-[#39327D]">{eventName}</span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[#737987]">
                    {t("الأحداث المعروضة أهداف مقترحة للمراجعة وليست تأكيدًا على أنها تُرسل حاليًا.", "These are recommended events to verify, not confirmation that they are currently being sent.")}
                  </p>
                </div>
              </div>
            </section>

            <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
              <section className="min-w-0 rounded-3xl border border-[#DCE4ED] bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F6] text-[#071D49]">
                    <ImageIcon size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black">{t("محتوى المنشور", "Post content")}</h2>
                    <p className="mt-1 text-xs text-[#52657E]">{t("اكتب نصًا واضحًا ومناسبًا للعملاء.", "Write clear content for your audience.")}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
                  <label className={labelClass}>{t("قوالب سريعة للمنشور", "Quick post templates")}</label>
                  <span className="text-[11px] text-[#8A86A0]">{t("اختر قالبًا ثم عدّل بياناته", "Choose a template, then edit its details")}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {postTemplates.map((template) => (
                    <button key={template.id} type="button" onClick={() => setCaption(template.text)} className="rounded-xl border border-[#DCE4ED] bg-[#FAF9FE] px-3 py-2 text-xs font-bold text-[#1765A8] transition hover:border-[#8D84D8] hover:bg-[#EEF2F6]">
                      + {template.label}
                    </button>
                  ))}
                </div>
                <label className={`${labelClass} mt-5`}>{t("نص الإعلان", "Caption")}</label>
                <textarea value={caption} onChange={(event) => setCaption(event.target.value)} rows={9} maxLength={5000} placeholder={t("اكتب وصف العقار أو المشروع والسعر والمنطقة والمميزات...", "Describe the property or project, price, location, and key features...")} className="mt-2 w-full resize-y rounded-xl border border-[#DCE4ED] bg-white p-4 text-sm leading-7 outline-none transition focus:border-[#1765A8] focus:ring-2 focus:ring-[#A6A9AE]/60" />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#737987]">
                  <span>{t("الحد الأقصى 5000 حرف", "Maximum 5000 characters")}</span>
                  <span>{caption.length} / 5000</span>
                </div>
                <button type="button" onClick={() => void copyCaption()} disabled={!caption.trim()} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#DCE4ED] px-3 py-2 text-sm font-semibold text-[#071D49] hover:bg-[#F7F8FA] disabled:opacity-50">
                  <Copy size={16} /> {t("نسخ النص", "Copy caption")}
                </button>

                <div className="my-6 border-t border-[#E5EAF0]" />
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2"><ImageIcon size={17} />{t("رابط الصورة العامة", "Public image URL")}</span>
                </label>
                <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." className={inputClass} />
                <p className="mt-2 text-xs leading-5 text-[#52657E]">{t("استخدم رابط صورة HTTPS عام يمكن للمنصة الوصول إليه.", "Use a public HTTPS image URL accessible to the platform.")}</p>

                <label className={`${labelClass} mt-5`}>
                  <span className="inline-flex items-center gap-2"><Link2 size={17} />{t("رابط صفحة العقار أو المشروع", "Property or project URL")}</span>
                </label>
                <input type="url" value={contentUrl} onChange={(event) => setContentUrl(event.target.value)} placeholder="https://your-domain.com/..." className={inputClass} />

                <div className="mt-7 overflow-hidden rounded-2xl border border-[#DCE4ED]">
                  <button type="button" onClick={() => setShowPreview((value) => !value)} aria-expanded={showPreview} className="flex w-full items-center justify-between gap-3 bg-[#F7F8FA] px-4 py-3 text-sm font-bold text-[#071D49]">
                    <span className="flex items-center gap-2"><Eye size={17} />{t("معاينة المنشور", "Post preview")}</span>
                    <span>{showPreview ? "−" : "+"}</span>
                  </button>
                  {showPreview && (
                    <div className="p-4">
                      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t("معاينة حسب المنصة", "Preview by platform")}>
                        {(["Facebook", "Instagram", "WhatsApp", "Telegram"] as Platform[]).map((platform) => (
                          <button key={platform} type="button" onClick={() => setPreviewPlatform(platform)} aria-pressed={previewPlatform === platform} className={`rounded-lg px-3 py-2 text-xs font-bold transition ${previewPlatform === platform ? "bg-[#071D49] text-white" : "bg-[#F3F1FA] text-[#52657E] hover:bg-[#EAE7F7]"}`}>
                            {platform}
                          </button>
                        ))}
                      </div>
                      <article className="mx-auto max-w-[520px] overflow-hidden rounded-2xl border border-[#E8E5F0] bg-white shadow-sm">
                        <div className="flex items-center gap-3 border-b border-[#F0EEF5] p-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#071D49] text-xs font-black text-white">BF</div>
                          <div className="min-w-0 flex-1"><p className="text-sm font-extrabold text-[#071D49]">Basma Future</p><p className="text-[11px] text-[#8A86A0]">{previewPlatform} · {t("معاينة فقط", "Preview only")}</p></div>
                          <span className="rounded-full bg-[#EEF2F6] px-2 py-1 text-[10px] font-bold text-[#1765A8]">{t("مسودة", "Draft")}</span>
                        </div>
                        {imageUrl && isValidHttpsUrl(imageUrl) ? (
                          <img src={imageUrl} alt={t("صورة المنشور", "Post image")} className="max-h-80 w-full bg-[#F7F8FA] object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        ) : (
                          <div className="flex min-h-40 items-center justify-center bg-[#F7F8FA] text-sm text-[#737987]"><div className="text-center"><ImageIcon className="mx-auto mb-2" size={28} />{t("أضف رابط صورة HTTPS لمعاينتها", "Add a public HTTPS image URL to preview it")}</div></div>
                        )}
                        <div className="p-4">
                          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[#39364D]">{caption.trim() || t("نص المنشور سيظهر هنا...", "Your caption will appear here...")}</p>
                          {contentUrl && isValidHttpsUrl(contentUrl) && <p className="mt-3 break-all text-xs font-semibold text-[#1765A8]">{contentUrl}</p>}
                        </div>
                      </article>
                      <p className="mt-3 text-[11px] leading-5 text-[#8A86A0]">{t("المعاينة تقريبية؛ قد يختلف تنسيق المنشور النهائي حسب المنصة ونوع الحساب.", "This is an indicative preview. Final formatting may vary by platform and account type.")}</p>
                    </div>
                  )}
                </div>
              </section>

              <section className="min-w-0 rounded-3xl border border-[#DCE4ED] bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F6] text-[#071D49]">
                    <Settings2 size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black">{t("منصات النشر", "Publishing platforms")}</h2>
                    <p className="mt-1 text-xs text-[#52657E]">{t("اختر المنصات المطلوبة.", "Choose target platforms.")}</p>
                  </div>
                </div>

                <button type="button" onClick={toggleAllPlatforms} className="mt-5 text-sm font-bold text-[#1765A8] hover:underline">
                  {selected.length === platforms.length ? t("إلغاء تحديد الكل", "Deselect all") : t("اختيار كل المنصات", "Select all platforms")}
                </button>

                <div className="mt-3 space-y-3">
                  {platforms.map((platform) => {
                    const checked = selected.includes(platform.name);
                    return (
                      <label key={platform.name} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${checked ? "border-[#1765A8] bg-[#F7F8FA]" : "border-[#DCE4ED] bg-white hover:border-[#B9B4D7]"}`}>
                        <input type="checkbox" checked={checked} onChange={() => togglePlatform(platform.name)} className="h-4 w-4 shrink-0 accent-[#071D49]" />
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: platform.color }}>
                          {platform.name === "WhatsApp" ? <MessageCircle size={20} /> : <Send size={19} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold">{platform.name}</span>
                          <span className="mt-1 block text-xs leading-5 text-[#52657E]">{t(platform.description, platform.name === "Facebook" ? "Publish to the company page" : platform.name === "Instagram" ? "Publish to the professional account" : platform.name === "WhatsApp" ? "WhatsApp Business messages" : "Send to the company channel")}</span>
                        </span>
                        {checked && <CheckCircle2 size={19} className="shrink-0 text-[#1765A8]" />}
                      </label>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-2xl border border-[#EEF2F6] bg-[#F7F8FA] p-4">
                  <ShieldCheck size={21} className="mb-2 text-[#1765A8]" />
                  <p className="text-xs font-extrabold text-[#071D49]">{t("حالة الربط تحتاج تأكيدًا من الخادم", "Connection status must be confirmed by the server")}</p>
                  <p className="mt-1 text-xs leading-6 text-[#52657E]">{t("اختيار المنصة يحدد وجهة الطلب فقط، ولا يؤكد أن الحساب متصل أو أن النشر متاح. تُحفظ مفاتيح API في الخادم فقط، ويجب اختبار صلاحيات كل منصة قبل الاعتماد عليها.", "Selecting a platform only adds it as a target. It does not confirm account connectivity or publishing access. Keep API secrets on the server and verify each platform's permissions before relying on it.")}</p>
                </div>

                <button type="button" onClick={() => void publish()} disabled={busy || !selected.length || !caption.trim()} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#071D49] px-5 py-4 font-bold text-white shadow-md transition hover:bg-[#071D49] disabled:cursor-not-allowed disabled:opacity-50">
                  {busy ? <RefreshCw size={19} className="animate-spin" /> : <Send size={19} />}
                  {busy ? t("جارٍ إرسال الطلب...", "Submitting...") : t("إرسال طلب النشر", "Submit publishing request")}
                </button>
                <p className="mt-3 text-xs leading-5 text-[#52657E]">{t("نجاح إرسال الطلب لا يعني بالضرورة نجاح النشر على جميع المنصات.", "A successful request does not necessarily mean every platform published the post.")}</p>
                {status && <StatusMessage message={status} isError={isError} />}
              </section>
            </div>
              </>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
