import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Search, Building2, MapPin } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";
import heroImage from "../assets/images/hero-navy-1536.webp";
import heroImageMobile from "../assets/images/hero-navy-768.webp";
import WhatsAppButton from "../components/WhatsAppButton";
const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

type ApiUnit = {
  id: string;
  title?: string | null;
  type: string;
  city: string;
  address?: string | null;
  description?: string | null;
  purpose?: string;
  price: number | string;
  areaSqm: number | string;
  bedrooms: number;
  bathrooms: number;
  images?: string[];
  finishing?: string | null;
  installmentText?: string | null;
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
  purpose: unit.purpose === "RENT" || unit.purpose === "rent" ? "rent" : "sale",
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
  featured: Boolean(unit.featured),
  createdAt: unit.createdAt,
});

export default function HomePage() {
  const { language, direction, t } = useI18n();
  const navigate = useNavigate();
  const isArabic = language === "ar";
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [city, setCity] = useState("");
  const [purpose, setPurpose] = useState("all");
  const [type, setType] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");

  useEffect(() => {
    let active = true;

    fetch(`${API_BASE}/api/units`)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          items?: ApiUnit[];
          message?: string;
        };
        if (!response.ok) throw new Error(data.message || "تعذر تحميل العقارات.");
        return data.items || [];
      })
      .then((items) => {
        if (!active) return;
        const mapped = items.map(mapUnit);
        setProperties(mapped.filter((property) => property.status === "available"));
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "تعذر تحميل العقارات.");
        }
      })
      .finally(() => {
        if (active) setLoadingProperties(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const cities = useMemo(
    () => [...new Set(properties.map((property) => property.location).filter(Boolean))].sort(),
    [properties],
  );

  const latestProperties = useMemo(
    () =>
      [...properties]
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
        .slice(0, 3),
    [properties],
  );

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (purpose !== "all") params.set("purpose", purpose);
    if (type !== "all") params.set("type", type);
    if (maxPrice) params.set("maxPrice", maxPrice);

    // The listings page remains the source of truth for browsing properties.
    // Pass chosen filters in the URL without changing the API or database.
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const Arrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <div dir={direction} className="min-h-screen overflow-x-clip bg-[#F7F8FA] text-[#071D49]">
      <Navbar />

      <main>
        {/* Hero: navy and white, with gold limited to a small accent */}
        <section className="relative isolate min-h-[700px] overflow-hidden bg-[#071D49] text-white sm:min-h-[735px] lg:min-h-[780px]">
          <img
            src={heroImage}
            srcSet={`${heroImageMobile} 768w, ${heroImage} 1536w`}
            sizes="100vw"
            alt={t("واجهة معمارية لمشروع عقاري", "Architectural real estate development")}
            width={1536}
            height={1024}
            fetchPriority="high"
            className="absolute inset-0 -z-30 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 -z-20 bg-[#061A3D]/50" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#061A3D]/90 via-[#061A3D]/55 to-[#061A3D]/10" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#061A3D]/90 via-transparent to-[#061A3D]/15" />

          <div className="mx-auto flex max-w-[1440px] items-center px-5 pb-[405px] pt-28 sm:px-8 sm:pb-[380px] sm:pt-32 lg:min-h-[650px] lg:px-14 lg:pb-[330px] lg:pt-28">
            <div className="max-w-4xl">
              <div className="mb-6 flex items-center gap-3 text-[10px] font-semibold tracking-[0.22em] text-white/75 sm:text-xs">
                <span className="h-px w-10 bg-white/80" />
                <span>FIC-G | FUTURE IMPRINT· REAL ESTATE</span>
              </div>

              <h1 className="max-w-4xl text-[clamp(2.45rem,5.6vw,5.1rem)] font-semibold leading-[1.16] tracking-tight">
                {t("مساحة تناسب", "A place for")}
                <span className="mt-1 block text-white">
                  {t("رؤيتك للمستقبل", "your next chapter")}
                  <span className="text-white/55">.</span>
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-sm leading-7 text-white/80 sm:mt-7 sm:text-base sm:leading-8 luxury-reveal">
                {t(
                  "اكتشف عقارات ومشروعات مختارة بعناية، وابحث عن المكان الذي يناسب أسلوب حياتك وخططك الاستثمارية.",
                  "Explore carefully selected properties and developments to find a place that fits your lifestyle and investment plans.",
                )}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/properties"
                  className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#071D49] shadow-[0_10px_28px_rgba(0,0,0,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#F1F5F9]"
                >
                  {t("استكشف العقارات", "Explore properties")}
                  <Arrow size={17} />
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-white/45 bg-white/5 px-7 py-3 text-sm font-semibold text-white transition duration-200 hover:border-white hover:bg-white/10"
                >
                  {t("تصفح المشروعات", "Browse developments")}
                </Link>
              </div>

              <div className="mt-9 flex items-center gap-3 text-xs text-white/70">
                <Building2 size={17} />
                <span>{t("عقارات حقيقية من قاعدة بيانات الشركة", "Live properties from the company database")}</span>
              </div>
            </div>
          </div>

          {/* White search panel */}
          <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-5 sm:px-8 sm:pb-8 lg:px-14 lg:pb-10">
            <div className="mx-auto max-w-[1360px] rounded-[1.5rem] border border-white/80 bg-white p-5 text-[#071D49] shadow-[0_24px_70px_rgba(0,0,0,0.20)] sm:p-7 lg:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.18em] text-slate-500">
                    {t("ابحث بذكاء", "PROPERTY SEARCH")}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold sm:text-2xl">
                    {t("اعثر على عقارك المناسب", "Find your right property")}
                  </h2>
                </div>
                <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9] text-[#1765A8] sm:flex">
                  <Search size={18} />
                </span>
              </div>

              <form onSubmit={submitSearch}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block text-xs font-semibold text-slate-600">
                    {t("المدينة / المنطقة", "City / Location")}
                    <span className="relative block">
                      <MapPin size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <select
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                        className="mt-2 min-h-[52px] w-full appearance-none rounded-xl border border-[#E1E7EF] bg-white px-10 py-3 text-sm text-slate-800 outline-none transition focus:border-[#1765A8] focus:ring-2 focus:ring-[#1765A8]/10"
                      >
                        <option value="">{t("كل المناطق", "All locations")}</option>
                        {cities.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </span>
                  </label>

                  <label className="block text-xs font-semibold text-slate-600">
                    {t("نوع العقار", "Property type")}
                    <select
                      value={type}
                      onChange={(event) => setType(event.target.value)}
                      className="mt-2 min-h-[52px] w-full rounded-xl border border-[#E1E7EF] bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-[#1765A8] focus:ring-2 focus:ring-[#1765A8]/10"
                    >
                      <option value="all">{t("كل الأنواع", "All types")}</option>
                      <option value="apartment">{t("شقة", "Apartment")}</option>
                      <option value="villa">{t("فيلا", "Villa")}</option>
                      <option value="duplex">{t("دوبلكس", "Duplex")}</option>
                      <option value="penthouse">{t("بنتهاوس", "Penthouse")}</option>
                      <option value="townhouse">{t("تاون هاوس", "Townhouse")}</option>
                      <option value="commercial">{t("تجاري", "Commercial")}</option>
                      <option value="land">{t("أرض", "Land")}</option>
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-slate-600">
                    {t("نوع العملية", "Purpose")}
                    <select
                      value={purpose}
                      onChange={(event) => setPurpose(event.target.value)}
                      className="mt-2 min-h-[52px] w-full rounded-xl border border-[#E1E7EF] bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-[#1765A8] focus:ring-2 focus:ring-[#1765A8]/10"
                    >
                      <option value="all">{t("شراء أو إيجار", "Buy or rent")}</option>
                      <option value="sale">{t("شراء", "Buy")}</option>
                      <option value="rent">{t("إيجار", "Rent")}</option>
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-slate-600">
                    {t("أقصى ميزانية (جنيه)", "Maximum budget (EGP)")}
                    <input
                      type="number"
                      min="0"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                      placeholder={t("مثال: 5000000", "e.g. 5000000")}
                      className="mt-2 min-h-[52px] w-full rounded-xl border border-[#E1E7EF] bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#1765A8] focus:ring-2 focus:ring-[#1765A8]/10"
                    />
                  </label>
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-6 text-slate-500">
                    {t("اختيارات بسيطة تساعدك تبدأ البحث.", "A few simple choices to start your search.")}
                  </p>
                  <button
                    type="submit"
                    className="inline-flex min-h-[50px] items-center justify-center gap-3 rounded-full bg-[#071D49] px-7 text-sm font-bold text-white shadow-[0_8px_20px_rgba(7,29,73,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#123A68] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17243A]"
                  >
                    <Search size={17} />
                    {t("ابحث عن العقارات", "Search properties")}
                    <Arrow size={17} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Latest live properties */}
        <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div className="mb-8 flex flex-col gap-4 border-b border-[#E1E7EF] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
                {t("اختيارات بصمة مستقبل", "BASMA MOSTAQBAL SELECTION")}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#071D49] sm:text-4xl">
                {t("أحدث العقارات", "Latest properties")}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                {t("وحدات متاحة يتم تحميلها مباشرة من قاعدة بيانات الشركة.", "Available units loaded directly from the company database.")}
              </p>
            </div>

            <Link
              to="/properties"
              className="inline-flex min-h-11 items-center gap-2 self-start border-b border-[#17243A] pb-1 text-sm font-bold text-[#071D49] transition hover:text-slate-500 sm:self-auto"
            >
              {t("عرض كل العقارات", "View all properties")}
              <Arrow size={17} />
            </Link>
          </div>

          {loadingProperties ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div role="alert" className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
              <h3 className="text-lg font-semibold text-[#071D49]">
                {t("تعذر تحميل العقارات حاليًا", "Properties could not be loaded")}
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                {t("تأكد أن خادم الـ API يعمل، ثم حدّث الصفحة.", "Check that the API server is running, then refresh the page.")}
              </p>
              <p className="mt-2 break-words text-xs text-slate-400">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-md bg-[#17243A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263954]"
              >
                {t("إعادة المحاولة", "Try again")}
              </button>
            </div>
          ) : latestProperties.length ? (
            <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {latestProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <Building2 className="mx-auto text-slate-400" size={30} />
              <h3 className="mt-4 text-lg font-semibold text-[#071D49]">
                {t("لا توجد عقارات متاحة حاليًا", "No available properties yet")}
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                {t("عند إضافة وحدات متاحة من لوحة الإدارة ستظهر هنا تلقائيًا.", "Available units added through the admin dashboard will appear here automatically.")}
              </p>
            </div>
          )}
        </section>

        {/* Submit property CTA — links to the existing public submission route */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071D49] via-[#0B2B59] to-[#123A68] text-white">
          <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
          <div className="absolute -bottom-28 right-10 h-72 w-72 rounded-full border border-white/15" aria-hidden="true" />

          <div className="relative mx-auto grid max-w-[1440px] gap-8 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:px-12 lg:py-20">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#D5D9DE]">
                <span className="h-px w-8 bg-[#A6A9AE]" />
                {t("للمُلّاك وأصحاب العقارات", "FOR PROPERTY OWNERS")}
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                {t("عندك عقار ومحتاج تعرضه للبيع أو الإيجار؟", "Have a property to sell or rent?")}
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                {t(
                  "ابعت تفاصيل عقارك لفريق بصمة مستقبل، وهنراجع البيانات ونتواصل معاك لمعرفة الخطوة المناسبة قبل نشر الإعلان.",
                  "Share your property details with Basma Mostaqbal. Our team will review the information and contact you about the next steps before the listing is published.",
                )}
              </p>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/75 sm:text-sm">
                <span className="inline-flex items-center gap-2"><Building2 size={16} className="text-[#D5D9DE]" />{t("شقق وفيلات وعقارات تجارية", "Apartments, villas and commercial properties")}</span>
                <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#A6A9AE]" />{t("مراجعة قبل النشر", "Reviewed before publication")}</span>
              </div>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row lg:min-w-[245px] lg:flex-col">
              <Link
                to="/request-property"
                className="inline-flex min-h-14 items-center justify-center gap-3 rounded-md bg-white px-7 py-4 text-sm font-bold text-[#071D49] shadow-[0_10px_28px_rgba(0,0,0,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#F1F5F9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t("أضف عقارك الآن", "Submit your property")}
                <Arrow size={17} />
              </Link>
              <p className="text-center text-xs leading-6 text-white/60 lg:text-start">
                {t("تقديم الطلب لا يعني نشر العقار تلقائيًا.", "Submitting does not publish your property automatically.")}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#F1F4F8]">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12 lg:py-16">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
                {t("الخطوة التالية", "YOUR NEXT STEP")}
              </p>
              <h2 className="mt-3 max-w-3xl text-2xl font-semibold leading-relaxed text-[#071D49] sm:text-3xl">
                {t("هل تحتاج مساعدة في اختيار العقار المناسب؟", "Need help finding the right property?")}
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-full bg-[#071D49] px-7 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(7,29,73,0.14)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#123A68]"
            >
              {t("تواصل مع فريقنا", "Contact our team")}
              <Arrow size={17} />
            </Link>
          </div>
        </section>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
}
