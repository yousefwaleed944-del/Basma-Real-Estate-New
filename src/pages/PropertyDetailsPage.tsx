import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import type { Property } from "../features/properties/property.types";
import SocialSharePanel from "../components/SocialSharePanel";
import AppointmentModal from "../components/AppointmentModal";
import { useI18n } from "../i18n/I18nContext";
import { trackEvent, trackMetaEvent } from "../lib/tracking";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

type ApiUnit = {
  id: string;
  code?: string | null;
  title?: string | null;
  type: string;
  city: string;
  address?: string | null;
  description?: string | null;
  purpose?: string;
  price: number | string;
  currency?: string | null;
  areaSqm: number | string;
  bedrooms: number;
  bathrooms: number;
  floor?: number | null;
  gardenSqm?: number | string | null;
  roofSqm?: number | string | null;
  downPayment?: number | string | null;
  installmentText?: string | null;
  installmentAmount?: number | string | null;
  installmentCount?: number | null;
  installmentFrequency?: string | null;
  maintenanceFee?: number | string | null;
  garageFee?: number | string | null;
  clubFee?: number | string | null;
  images?: string[];
  finishing?: string | null;
  available: boolean;
  featured?: boolean;
  createdAt: string;
};

const mapUnit = (unit: ApiUnit): Property => ({
  id: unit.id,
  title: unit.title || "وحدة عقارية",
  location: unit.city || "مصر",
  address: unit.address || undefined,
  price: Number(unit.price),
  area: Number(unit.areaSqm),
  bedrooms: Number(unit.bedrooms || 0),
  bathrooms: Number(unit.bathrooms || 0),
  image: unit.images?.[0] || "",
  images: unit.images || [],
  purpose: String(unit.purpose || "sale").toLowerCase() === "rent" ? "rent" : "sale",
  type: ({
    APARTMENT: "apartment",
    VILLA: "villa",
    DUPLEX: "duplex",
    PENTHOUSE: "penthouse",
    TOWNHOUSE: "townhouse",
    TWIN_HOUSE: "twin-house",
    RETAIL: "commercial",
    OFFICE: "commercial",
    CLINIC: "commercial",
    LAND: "land",
    STUDIO: "apartment",
  } as Record<string, Property["type"]>)[unit.type] || "apartment",
  status: unit.available ? "available" : "sold",
  finishing: unit.finishing as Property["finishing"],
  paymentSystem: unit.installmentText ? "installments" : "cash",
  paymentPlan: unit.installmentText || undefined,
  description: unit.description || undefined,
  featured: unit.featured || false,
  createdAt: unit.createdAt,
});

const formatNumber = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(number);
};

const formatMoney = (value: number | string | null | undefined, currency = "EGP") => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(number)} ${currency === "EGP" ? "جنيه" : currency}`;
};

const typeLabels: Record<string, string> = {
  APARTMENT: "شقة",
  VILLA: "فيلا",
  TOWNHOUSE: "تاون هاوس",
  TWIN_HOUSE: "توين هاوس",
  DUPLEX: "دوبلكس",
  PENTHOUSE: "بنتهاوس",
  STUDIO: "استوديو",
  OFFICE: "مكتب إداري",
  RETAIL: "محل تجاري",
  CLINIC: "عيادة",
  LAND: "أرض",
  OTHER: "عقار آخر",
};

const frequencyLabels: Record<string, string> = {
  MONTHLY: "شهريًا",
  QUARTERLY: "كل 3 شهور",
  YEARLY: "سنويًا",
  ANNUALLY: "سنويًا",
  WEEKLY: "أسبوعيًا",
};


function InfoCard({ label, value, icon }: { label: string; value: string | number; icon?: string }) {
  return (
    <div className="rounded-2xl border border-[#EAE9F4] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        {icon && <span aria-hidden="true">{icon}</span>}
        <span>{label}</span>
      </div>
      <p className="mt-2 break-words text-lg font-extrabold text-[#071D49]">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="max-w-[65%] text-start text-sm font-bold text-slate-800">{value}</span>
    </div>
  );
}

export default function PropertyDetailsPage() {
  const params = useParams<{ idOrSlug?: string; id?: string; propertyId?: string; unitId?: string }>();
  const id = params.idOrSlug ?? params.id ?? params.propertyId ?? params.unitId;
  const { direction } = useI18n();
  const [unit, setUnit] = useState<ApiUnit | undefined>();
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setUnit(undefined);
    if (!id) {
      setLoading(false);
      return () => { active = false; };
    }

    fetch(`${API_BASE}/api/units/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({})) as ApiUnit & { message?: string };
        if (!response.ok) throw new Error(data.message || "تعذر تحميل العقار.");
        return data;
      })
      .then((data) => {
        if (active) {
          setUnit(data);
          setActiveImage(0);
          setImageFailed(false);
        }
      })
      .catch(() => {
        if (active) setUnit(undefined);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id]);

  const property = useMemo(() => (unit ? mapUnit(unit) : undefined), [unit]);
  useEffect(() => {
    if (!unit) return;
    trackEvent({ eventName: "ViewContent", entityType: "property", entityId: unit.id, metadata: { code: unit.code || null } });
    trackMetaEvent("ViewContent", { content_type: "product", content_ids: [unit.id] });
  }, [unit]);

  const currency = unit?.currency || "EGP";
  const images = unit?.images?.filter(Boolean) || [];
  const currentImage = images[activeImage] || images[0] || "";
 

  if (loading) {
    return (
      <div dir={direction} className="min-h-screen bg-[#FFFFFF] px-5 py-24 text-center text-[#071D49]">
        <div className="mx-auto max-w-md rounded-3xl border border-[#E5EAF0] bg-white p-10 shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E5EAF0] border-t-[#071D49]" />
          <p className="mt-5 font-bold">جارٍ تحميل بيانات العقار...</p>
          <p className="mt-2 text-sm text-slate-500">لحظات ونجهز لك التفاصيل</p>
        </div>
      </div>
    );
  }

  if (!unit || !property) {
    return (
      <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#071D49]">
        <Navbar />
        <main className="mx-auto max-w-4xl px-5 py-24 text-center">
          <div className="rounded-3xl border border-[#E5EAF0] bg-white px-6 py-14 shadow-sm">
            <div className="text-5xl" aria-hidden="true">⌂</div>
            <h1 className="mt-5 text-3xl font-black text-slate-900">العقار غير موجود</h1>
            <p className="mt-4 leading-7 text-slate-600">العقار المطلوب غير موجود ضمن العقارات المنشورة حاليًا، أو قد يكون غير متاح.</p>
            <Link to="/properties" className="mt-7 inline-flex rounded-xl bg-[#071D49] px-6 py-3 font-bold text-white transition hover:bg-[#071D49]">
              العودة إلى العقارات
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const priceLabel = formatMoney(unit.price, currency);
  const downPaymentLabel = formatMoney(unit.downPayment, currency);
  const installmentLabel = formatMoney(unit.installmentAmount, currency);
  const maintenanceLabel = formatMoney(unit.maintenanceFee, currency);
  const garageLabel = formatMoney(unit.garageFee, currency);
  const clubLabel = formatMoney(unit.clubFee, currency);
  // رقم التواصل الرسمي ثابت لجميع العقارات، ولا يعتمد على بيانات الوحدة.
  const companyPhoneDisplay = "01111959090";
  const companyPhoneTel = "+201111959090";
  const companyWhatsApp = "201111959090";
  const companyContactMessage = `مرحباً، أريد الاستفسار عن العقار ${unit.title || ""}${unit.code ? ` - كود ${unit.code}` : ""}`;
  const generalWhatsApp = `https://wa.me/${companyWhatsApp}?text=${encodeURIComponent(companyContactMessage)}`;

  return (
    <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#071D49]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/properties" className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF0] bg-white px-4 py-2.5 text-sm font-bold text-[#071D49] transition hover:border-[#071D49]">
            <span aria-hidden="true">→</span> العودة إلى العقارات
          </Link>
          {unit.code && (
            <span className="rounded-full border border-[#E5EAF0] bg-white px-4 py-2 text-sm font-bold text-slate-600">
              كود العقار: <bdi>{unit.code}</bdi>
            </span>
          )}
        </div>

        <section className="overflow-hidden rounded-3xl border border-[#E5EAF0] bg-white shadow-sm">
          <div className="grid lg:grid-cols-[1.25fr_0.75fr]">
            <div className="relative min-w-0 bg-slate-100">
              {currentImage && !imageFailed ? (
                <img
                  src={currentImage}
                  alt={unit.title || "صورة العقار"}
                  fetchPriority="high"
                  onError={() => setImageFailed(true)}
                  className="h-72 w-full object-cover sm:h-[440px] lg:h-[540px]"
                />
              ) : (
                <div className="flex h-72 items-center justify-center bg-gradient-to-br from-[#ECEBFA] to-[#FFFFFF] text-center sm:h-[440px] lg:h-[540px]">
                  <div>
                    <div className="text-6xl" aria-hidden="true">⌂</div>
                    <p className="mt-3 font-bold text-[#071D49]">صور العقار غير متاحة</p>
                  </div>
                </div>
              )}
              <div className="absolute right-4 top-4 flex flex-wrap gap-2">
                <span className={`rounded-full px-4 py-2 text-sm font-extrabold shadow-sm ${unit.purpose?.toUpperCase() === "RENT" ? "bg-amber-100 text-amber-800" : "bg-white text-[#071D49]"}`}>
                  {unit.purpose?.toUpperCase() === "RENT" ? "للإيجار" : "للبيع"}
                </span>
                <span className={`rounded-full px-4 py-2 text-sm font-extrabold shadow-sm ${unit.available ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                  {unit.available ? "متاح الآن" : "غير متاح"}
                </span>
                {unit.featured && <span className="rounded-full bg-[#071D49] px-4 py-2 text-sm font-extrabold text-white shadow-sm">عقار مميز</span>}
              </div>
              {images.length > 1 && (
                <>
                  <button type="button" aria-label="الصورة السابقة" onClick={() => { setActiveImage((index) => (index - 1 + images.length) % images.length); setImageFailed(false); }} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl font-black text-[#071D49] shadow transition hover:bg-white">‹</button>
                  <button type="button" aria-label="الصورة التالية" onClick={() => { setActiveImage((index) => (index + 1) % images.length); setImageFailed(false); }} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl font-black text-[#071D49] shadow transition hover:bg-white">›</button>
                  <span className="absolute bottom-4 left-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white">
                    {activeImage + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-col p-5 sm:p-8 lg:p-9">
              <p className="text-xs font-black tracking-[0.16em] text-[#52657E]">BASMA MOSTAQBAL · REAL ESTATE</p>
              <h1 className="mt-4 text-2xl font-black leading-tight text-[#071D49] sm:text-3xl">{unit.title || "وحدة عقارية"}</h1>
              <p className="mt-3 flex items-start gap-2 leading-7 text-slate-500">
                <span aria-hidden="true">⌖</span>
                <span>{unit.city || "مصر"}{unit.address ? `، ${unit.address}` : ""}</span>
              </p>

              <div className="mt-7 rounded-2xl bg-[#F4F3FC] p-5">
                <p className="text-sm font-semibold text-slate-500">{unit.purpose?.toUpperCase() === "RENT" ? "قيمة الإيجار" : "السعر المطلوب"}</p>
                <p className="mt-2 text-3xl font-black text-[#071D49]">{priceLabel || "السعر عند التواصل"}</p>
                {downPaymentLabel && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E1DFF4] pt-4">
                    <span className="text-sm text-slate-600">المقدم</span>
                    <span className="font-extrabold text-[#071D49]">{downPaymentLabel}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <InfoCard label="المساحة" value={`${formatNumber(unit.areaSqm)} م²`} icon="↔" />
                <InfoCard label="نوع العقار" value={typeLabels[unit.type] || "عقار"} icon="⌂" />
                <InfoCard label="غرف النوم" value={formatNumber(unit.bedrooms)} icon="▤" />
                <InfoCard label="الحمامات" value={formatNumber(unit.bathrooms)} icon="♧" />
              </div>

              <div className="mt-auto grid gap-3 pt-6 sm:grid-cols-2">
                <button type="button" onClick={() => setAppointmentOpen(true)} disabled={!unit.available} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#22236B] px-4 py-3 text-center font-extrabold text-white transition hover:bg-[#071D49] disabled:cursor-not-allowed disabled:opacity-50">
                  <span aria-hidden="true">▣</span> احجز معاينة
                </button>
                <a href={generalWhatsApp} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#071D49] px-4 py-3 text-center font-extrabold text-white transition hover:bg-[#071D49]">
                  <span aria-hidden="true">☏</span> استفسر عبر WhatsApp
                </a>
                <a href="#property-contacts" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#DCE4ED] bg-white px-4 py-3 text-center font-extrabold text-[#071D49] transition hover:bg-[#F7F8FA]">
                  بيانات التواصل
                </a>
              </div>
            </div>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2 border-t border-slate-100 p-3 sm:grid-cols-6 md:grid-cols-8">
              {images.map((image, index) => (
                <button key={`${image}-${index}`} type="button" onClick={() => { setActiveImage(index); setImageFailed(false); }} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={activeImage === index} className={`overflow-hidden rounded-xl border-2 transition ${activeImage === index ? "border-[#071D49] ring-2 ring-[#071D49]/10" : "border-transparent opacity-75 hover:opacity-100"}`}>
                  <img src={image} alt={`${unit.title || "العقار"} - ${index + 1}`} loading="lazy" className="h-16 w-full object-cover sm:h-20" />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EEF2F6] text-xl text-[#071D49]" aria-hidden="true">▦</span>
                <div>
                  <h2 className="text-xl font-black">مواصفات العقار</h2>
                  <p className="mt-1 text-sm text-slate-500">تفاصيل الوحدة المسجلة</p>
                </div>
              </div>
              <div className="grid gap-x-8 sm:grid-cols-2">
                <DetailRow label="كود العقار" value={unit.code} />
                <DetailRow label="المدينة" value={unit.city} />
                <DetailRow label="العنوان" value={unit.address} />
                <DetailRow label="نوع العقار" value={typeLabels[unit.type] || unit.type} />
                <DetailRow label="الدور" value={unit.floor !== null && unit.floor !== undefined ? formatNumber(unit.floor) : undefined} />
                <DetailRow label="التشطيب" value={unit.finishing} />
                <DetailRow label="مساحة الحديقة" value={unit.gardenSqm !== null && unit.gardenSqm !== undefined ? `${formatNumber(unit.gardenSqm)} م²` : undefined} />
                <DetailRow label="مساحة الروف" value={unit.roofSqm !== null && unit.roofSqm !== undefined ? `${formatNumber(unit.roofSqm)} م²` : undefined} />
                <DetailRow label="حالة التوفر" value={unit.available ? "متاح" : "غير متاح"} />
              </div>
            </section>

            {(unit.description || unit.installmentText || installmentLabel || unit.installmentCount) && (
              <section className="rounded-3xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-5 flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EEF2F6] text-xl text-[#071D49]" aria-hidden="true">▤</span>
                  <div>
                    <h2 className="text-xl font-black">الوصف وخطة السداد</h2>
                    <p className="mt-1 text-sm text-slate-500">معلومات إضافية قبل اتخاذ القرار</p>
                  </div>
                </div>
                {unit.description && <p className="whitespace-pre-line leading-8 text-slate-600">{unit.description}</p>}
                {(unit.installmentText || installmentLabel || unit.installmentCount) && (
                  <div className="mt-5 rounded-2xl border border-[#E7E5F5] bg-[#F8F7FE] p-5">
                    <h3 className="font-extrabold text-[#071D49]">تفاصيل التقسيط</h3>
                    {unit.installmentText && <p className="mt-2 leading-7 text-slate-600">{unit.installmentText}</p>}
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {installmentLabel && <InfoCard label="قيمة القسط" value={installmentLabel} />}
                      {unit.installmentCount != null && <InfoCard label="عدد الأقساط" value={formatNumber(unit.installmentCount)} />}
                      {unit.installmentFrequency && <InfoCard label="دورية السداد" value={frequencyLabels[unit.installmentFrequency.toUpperCase()] || unit.installmentFrequency} />}
                    </div>
                  </div>
                )}
              </section>
            )}

            {(maintenanceLabel || garageLabel || clubLabel) && (
              <section className="rounded-3xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-5 flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EEF2F6] text-xl text-[#071D49]" aria-hidden="true">٪</span>
                  <div>
                    <h2 className="text-xl font-black">المصاريف الإضافية</h2>
                    <p className="mt-1 text-sm text-slate-500">المبالغ المسجلة للعقار</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {maintenanceLabel && <InfoCard label="مصاريف الصيانة" value={maintenanceLabel} />}
                  {garageLabel && <InfoCard label="رسوم الجراج" value={garageLabel} />}
                  {clubLabel && <InfoCard label="رسوم النادي" value={clubLabel} />}
                </div>
              </section>
            )}

            <section id="property-contacts" className="scroll-mt-24 rounded-3xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EEF2F6] text-xl text-[#071D49]" aria-hidden="true">☏</span>
                <div>
                  <h2 className="text-xl font-black">جهات التواصل</h2>
                  <p className="mt-1 text-sm text-slate-500">تواصل للاستفسار عن هذا العقار</p>
                </div>
              </div>
              <div className="mb-4 rounded-2xl border border-[#DCE4ED] bg-[#F7F8FA] p-4">
                <p className="text-sm font-bold text-[#071D49]">تواصل مباشرة مع بصمة مستقبل</p>
                <a href={`tel:${companyPhoneTel}`} dir="ltr" className="mt-2 inline-block text-xl font-black tracking-wide text-[#071D49]">
                  {companyPhoneDisplay}
                </a>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={`tel:${companyPhoneTel}`} className="rounded-xl border border-[#071D49]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#071D49]">اتصال بالشركة</a>
                  <a href={generalWhatsApp} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white">واتساب الشركة</a>
                  <button type="button" onClick={() => setAppointmentOpen(true)} disabled={!unit.available} className="rounded-xl bg-[#071D49] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">تحديد معاينة</button>
                </div>
              </div>
              <p className="text-sm leading-7 text-slate-600">
                رقم بصمة مستقبل الرسمي موحّد لجميع العقارات، ويمكنك التواصل مع فريقنا مباشرة للاستفسار أو حجز المعاينة.
              </p>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <section className="rounded-3xl border border-[#E5EAF0] bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black">ملخص السعر</h2>
              <div className="mt-3">
                <DetailRow label={unit.purpose?.toUpperCase() === "RENT" ? "الإيجار" : "السعر"} value={priceLabel} />
                <DetailRow label="المقدم" value={downPaymentLabel} />
                <DetailRow label="القسط" value={installmentLabel} />
                <DetailRow label="الصيانة" value={maintenanceLabel} />
                <DetailRow label="الجراج" value={garageLabel} />
                <DetailRow label="النادي" value={clubLabel} />
              </div>
              <a href={generalWhatsApp} target="_blank" rel="noreferrer" className="mt-5 block rounded-xl bg-[#071D49] px-4 py-3 text-center font-extrabold text-white transition hover:bg-[#071D49]">
                اطلب تفاصيل السعر
              </a>
            </section>
            <section className="rounded-3xl border border-[#E5EAF0] bg-white p-5 text-sm leading-7 text-slate-500 shadow-sm">
              <p className="font-bold text-[#071D49]">ملاحظة</p>
              <p className="mt-2">الأسعار والمواصفات المعروضة هي البيانات المسجلة لهذا العقار. يُرجى التأكد من التفاصيل النهائية مع فريق المبيعات.</p>
            </section>
          </aside>
        </div>

        <div className="mt-6">
          <SocialSharePanel property={property} />
        </div>
      </main>

      <Footer />
      <AppointmentModal
        open={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
        apiBase={API_BASE}
        property={{
          id: unit.id,
          title: unit.title,
          code: unit.code,
          city: unit.city,
          type: unit.type,
          purpose: unit.purpose,
        }}
      />
    </div>
  );
}
