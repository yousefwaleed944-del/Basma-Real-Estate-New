import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import { trackEvent, trackMetaEvent } from "../lib/tracking";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const PHONE_DISPLAY = "01111959090";
const PHONE_TEL = "+201111959090";
const WHATSAPP = "201111959090";

type UnitType = {
  type?: string;
  bedrooms?: number | null;
  areaMin?: number | string | null;
  areaMax?: number | string | null;
};

type ApiProject = {
  id: string;
  slug?: string | null;
  name: string;
  city?: string | null;
  area?: string | null;
  summary?: string | null;
  description?: string | null;
  status?: string;
  images?: string[] | null;
  startingPrice?: number | string | null;
  currency?: string | null;
  deliveryDate?: string | null;
  paymentPlan?: string | null;
  unitTypes?: UnitType[] | null;
  developer?: { name?: string | null } | null;
};

const typeLabels: Record<string, string> = {
  APARTMENT: "شقة",
  VILLA: "فيلا",
  TOWNHOUSE: "تاون هاوس",
  TWIN_HOUSE: "توين هاوس",
  DUPLEX: "دوبلكس",
  PENTHOUSE: "بنتهاوس",
  STUDIO: "استوديو",
  CHALET: "شاليه",
  LOFT: "لوفت",
  CABANA: "كابانا",
  SERVICE_APARTMENT: "شقة فندقية",
  FAMILY_APARTMENT: "شقة عائلية",
  OTHER: "نوع وحدة",
};

function number(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat("ar-EG").format(n) : String(value);
}

function unitTypeName(value?: string) {
  if (!value) return "وحدة سكنية";
  return typeLabels[value.toUpperCase()] || value.replaceAll("_", " ");
}

export default function ProjectDetailsPage() {
  const { idOrSlug = "" } = useParams<{ idOrSlug: string }>();
  const { direction } = useI18n();
  const [project, setProject] = useState<ApiProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedType, setSelectedType] = useState<UnitType | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProject() {
      setLoading(true);
      setError("");
      setProject(null);
      try {
        // نستخدم نفس endpoint العام الذي تعتمد عليه صفحة المشروعات.
        const response = await fetch(`${API_BASE}/api/projects?page=1&limit=100`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "تعذر تحميل بيانات المشروع.");
        const items: ApiProject[] = Array.isArray(data.items) ? data.items : [];
        const found = items.find((item) =>
          item.id === idOrSlug || item.slug === idOrSlug
        );
        if (!found || found.status !== "PUBLISHED") {
          throw new Error("المشروع غير موجود أو غير منشور حاليًا.");
        }
        setProject(found);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "حدث خطأ أثناء تحميل المشروع.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadProject();
    return () => controller.abort();
  }, [idOrSlug]);

  useEffect(() => {
    if (!project) return;
    trackEvent({ eventName: "ViewContent", entityType: "project", entityId: project.id });
    trackMetaEvent("ViewContent", { content_type: "product", content_ids: [project.id] });
  }, [project]);

  const images = useMemo(
    () => (Array.isArray(project?.images) ? project.images.filter((x): x is string => typeof x === "string" && !!x) : []),
    [project]
  );
  const unitTypes = useMemo(
    () => Array.isArray(project?.unitTypes) ? project.unitTypes.filter((item) => item && item.type) : [],
    [project]
  );

  const contactMessage = project
    ? `مرحباً، أريد تفاصيل عن مشروع ${project.name}${selectedType?.type ? ` - ${unitTypeName(selectedType.type)}` : ""}${selectedType?.bedrooms ? ` - ${selectedType.bedrooms} غرف` : ""}.`
    : "مرحباً، أريد الاستفسار عن أحد مشروعات بصمة مستقبل.";
  const whatsappUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(contactMessage)}`;

  return (
    <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6">
          <Link to="/projects" className="inline-flex rounded-xl border border-[#DCD9F0] bg-white px-4 py-2.5 text-sm font-bold text-[#29245F] hover:bg-[#F0EFFB]">
            ← العودة إلى المشروعات
          </Link>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-[#E7E5F0] bg-white p-14 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E7E5F0] border-t-[#29245F]" />
            <p className="mt-4 font-bold">جارٍ تحميل تفاصيل المشروع...</p>
          </div>
        ) : error || !project ? (
          <div className="rounded-3xl border border-[#E7E5F0] bg-white p-12 text-center">
            <h1 className="text-2xl font-black">تعذر عرض المشروع</h1>
            <p className="mt-3 text-slate-600">{error || "المشروع غير موجود."}</p>
            <Link to="/projects" className="mt-6 inline-flex rounded-xl bg-[#29245F] px-6 py-3 font-bold text-white">عرض المشروعات</Link>
          </div>
        ) : (
          <>
            <section className="overflow-hidden rounded-3xl border border-[#E7E5F0] bg-white shadow-sm">
              {images.length > 0 ? (
                <img src={images[0]} alt={project.name} className="h-72 w-full object-cover sm:h-[460px]" />
              ) : (
                <div className="flex h-64 items-center justify-center bg-gradient-to-br from-[#29245F] to-[#171441] text-3xl font-black text-white">{project.name}</div>
              )}
              <div className="grid gap-6 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <p className="text-xs font-black tracking-[.2em] text-[#7772B5]">BASMA MOSTAQBAL · PROJECT DETAILS</p>
                  <h1 className="mt-3 text-3xl font-black sm:text-5xl">{project.name}</h1>
                  {(project.city || project.area) && <p className="mt-3 text-slate-500">{[project.city, project.area].filter(Boolean).join("، ")}</p>}
                  {project.developer?.name && <p className="mt-2 text-sm font-semibold text-[#7772B5]">المطور: {project.developer.name}</p>}
                  {(project.summary || project.description) && <p className="mt-5 max-w-3xl whitespace-pre-line leading-8 text-slate-600">{project.summary || project.description}</p>}
                </div>
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#29245F] px-6 py-3 font-extrabold text-white hover:bg-[#171441]">
                  اطلب تفاصيل المشروع عبر WhatsApp
                </a>
              </div>
            </section>

            {images.length > 1 && (
              <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.slice(1).map((src, index) => <img key={`${src}-${index}`} src={src} alt={`${project.name} ${index + 2}`} loading="lazy" className="h-40 w-full rounded-2xl object-cover sm:h-52" />)}
              </section>
            )}

            <section className="mt-8 rounded-3xl border border-[#E7E5F0] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#7772B5]">UNIT TYPES</p>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">أنواع الوحدات بالمشروع</h2>
                  <p className="mt-2 text-sm text-slate-500">المساحات والتصنيفات المسجلة للمشروع.</p>
                </div>
                <span className="rounded-full bg-[#F0EFFB] px-4 py-2 text-sm font-bold text-[#29245F]">{unitTypes.length} أنواع</span>
              </div>

              {unitTypes.length ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {unitTypes.map((item, index) => {
                    const selected = selectedType === item;
                    const areaMin = item.areaMin;
                    const areaMax = item.areaMax;
                    const areaText = areaMin != null && areaMax != null
                      ? Number(areaMin) === Number(areaMax)
                        ? `${number(areaMin)} م²`
                        : `${number(areaMin)} – ${number(areaMax)} م²`
                      : areaMin != null ? `يبدأ من ${number(areaMin)} م²` : areaMax != null ? `حتى ${number(areaMax)} م²` : "المساحة عند التواصل";
                    return (
                      <button key={`${item.type}-${item.bedrooms}-${index}`} type="button" onClick={() => setSelectedType(item)} className={`rounded-2xl border p-5 text-start transition hover:-translate-y-0.5 hover:shadow-md ${selected ? "border-[#29245F] bg-[#F0EFFB] ring-2 ring-[#29245F]/10" : "border-[#E7E5F0] bg-white"}`}>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-lg font-black">{unitTypeName(item.type)}</h3>
                          <span className="rounded-full bg-[#F0EFFB] px-3 py-1 text-xs font-bold text-[#29245F]">{areaText}</span>
                        </div>
                        {item.bedrooms != null && <p className="mt-3 text-sm text-slate-600">{number(item.bedrooms)} غرف نوم</p>}
                        <p className="mt-4 text-xs font-bold text-[#7772B5]">{selected ? "تم اختيار النوع" : "اضغط لاختيار هذا النوع"}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-[#DCD9F0] bg-[#F7F7FB] p-8 text-center text-slate-500">
                  لم تتم إضافة أنواع وحدات لهذا المشروع بعد.
                </div>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F7F7FB] p-5">
                <div>
                  <p className="font-extrabold">مهتم بالمشروع؟</p>
                  <p className="mt-1 text-sm text-slate-500">{selectedType ? `طلب تفاصيل عن ${unitTypeName(selectedType.type)}` : "اختر نوع وحدة لإرسال استفسارك عنه، أو اطلب تفاصيل المشروع بالكامل."}</p>
                </div>
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#29245F] px-5 py-3 text-sm font-bold text-white">اطلب التفاصيل</a>
              </div>
            </section>

            {project.paymentPlan && (
              <section className="mt-6 rounded-3xl border border-[#E7E5F0] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="text-2xl font-black">خطة السداد</h2>
                <p className="mt-4 whitespace-pre-line leading-8 text-slate-600">{project.paymentPlan}</p>
              </section>
            )}

            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              {project.startingPrice != null && <div className="rounded-2xl border border-[#E7E5F0] bg-white p-5"><p className="text-sm text-slate-500">السعر يبدأ من</p><p className="mt-2 text-2xl font-black">{number(project.startingPrice)} {project.currency || "EGP"}</p></div>}
              {project.deliveryDate && <div className="rounded-2xl border border-[#E7E5F0] bg-white p-5"><p className="text-sm text-slate-500">موعد التسليم المسجل</p><p className="mt-2 text-xl font-black">{new Date(project.deliveryDate).toLocaleDateString("ar-EG")}</p></div>}
            </section>
            <div className="mt-7 rounded-2xl bg-[#29245F] p-6 text-white sm:flex sm:items-center sm:justify-between">
              <div><h2 className="text-xl font-black">تواصل مع فريق بصمة مستقبل</h2><p className="mt-2 text-sm text-white/75">{PHONE_DISPLAY}</p></div>
              <a href={`tel:${PHONE_TEL}`} className="mt-4 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-[#29245F] sm:mt-0">اتصل بنا</a>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
