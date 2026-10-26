import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import heroImage from "../assets/images/hero-navy.png";

const cities = [
  { value: "", ar: "كل المناطق", en: "All locations" },
  { value: "القاهرة الجديدة", ar: "القاهرة الجديدة", en: "New Cairo" },
  { value: "مدينة الشروق", ar: "مدينة الشروق", en: "El Shorouk" },
  { value: "الشيخ زايد", ar: "الشيخ زايد", en: "Sheikh Zayed" },
  { value: "العاصمة الإدارية الجديدة", ar: "العاصمة الإدارية الجديدة", en: "New Administrative Capital" },
  { value: "الساحل الشمالي", ar: "الساحل الشمالي", en: "North Coast" },
];

const types = [
  { value: "", ar: "كل أنواع العقارات", en: "All property types" },
  { value: "apartment", ar: "شقق سكنية", en: "Apartments" },
  { value: "villa", ar: "فلل مستقلة", en: "Villas" },
  { value: "townhouse", ar: "تاون هاوس", en: "Townhouses" },
  { value: "duplex", ar: "دوبلكس", en: "Duplexes" },
  { value: "commercial", ar: "عقارات تجارية", en: "Commercial" },
  { value: "land", ar: "أراضي", en: "Land" },
];

const purposes = [
  { value: "all", ar: "شراء أو إيجار", en: "Buy or rent" },
  { value: "sale", ar: "شراء", en: "Buy" },
  { value: "rent", ar: "إيجار", en: "Rent" },
];

const budgets = [
  { value: "", ar: "كل الميزانيات", en: "Any budget" },
  { value: "3000000", ar: "حتى 3 مليون جنيه", en: "Up to EGP 3M" },
  { value: "5000000", ar: "حتى 5 مليون جنيه", en: "Up to EGP 5M" },
  { value: "10000000", ar: "حتى 10 مليون جنيه", en: "Up to EGP 10M" },
  { value: "20000000", ar: "حتى 20 مليون جنيه", en: "Up to EGP 20M" },
];

const roomOptions = [
  { value: "", ar: "كل الغرف", en: "Any bedrooms" },
  { value: "1", ar: "غرفة واحدة", en: "1 bedroom" },
  { value: "2", ar: "غرفتان", en: "2 bedrooms" },
  { value: "3", ar: "3 غرف", en: "3 bedrooms" },
  { value: "4", ar: "4 غرف أو أكثر", en: "4+ bedrooms" },
];

export default function HomePage() {
  const { t, direction } = useI18n();
  const navigate = useNavigate();
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("all");
  const [budget, setBudget] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [payment, setPayment] = useState("");

  const fieldClass =
    "mt-2 min-h-[50px] w-full border border-white/15 bg-[#171441] px-3 py-3 text-sm font-medium text-white outline-none transition focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20";

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location) params.set("location", location);
    if (type) params.set("type", type);
    if (purpose !== "all") params.set("purpose", purpose);
    if (budget) params.set("maxPrice", budget);
    if (bedrooms) params.set("bedrooms", bedrooms);
    if (payment) params.set("paymentSystem", payment);
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div dir={direction} className="min-h-screen overflow-x-clip bg-[#F7F7FB] text-[#171441]">
      <Navbar />
      <main>
        <section className="relative isolate flex min-h-[760px] flex-col overflow-hidden bg-[#171441] text-white lg:min-h-[840px]">
          <img
            src={heroImage}
            alt={t("مشهد معماري فاخر يعكس الاستثمار العقاري", "Premium architecture representing real estate investment")}
            fetchPriority="high"
            className="absolute inset-0 -z-30 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 -z-20 bg-[#171441]/35" />
          <div className="absolute inset-0 -z-20 bg-gradient-to-l from-[#171441]/95 via-[#171441]/55 to-[#171441]/10" />
          <div className="absolute inset-0 -z-20 bg-gradient-to-t from-[#171441]/90 via-transparent to-[#171441]/35" />

          <div className="mx-auto flex w-full max-w-[1600px] flex-1 items-center justify-end px-5 pb-64 pt-32 text-right sm:px-8 md:px-12 lg:px-16 lg:pb-64 lg:pt-36">
            <div className="w-full max-w-[760px]">
              <p className="flex items-center justify-start gap-4 text-[10px] font-semibold tracking-[0.16em] text-[#C9C6FF] sm:text-xs">
                <span className="h-px w-12 bg-[#29245F]" />
                {t("بصمة مستقبل · استثمار عقاري برؤية أبعد", "BASMA MOSTAQBAL · INVEST BEYOND TODAY")}
              </p>

              <h1 className="mt-7 max-w-[760px] text-[38px] font-semibold leading-[1.5] tracking-normal sm:text-5xl md:text-6xl lg:text-[68px]">
                {t("استثمر اليوم.", "Invest in")}
                <span className="mt-1 block font-medium text-[#C9C6FF]">
                  {t("وابنِ قيمة الغد.", "tomorrow's value.")}
                </span>
              </h1>

              <p className="mt-6 ml-auto max-w-[620px] text-sm leading-8 text-white/85 sm:text-base sm:leading-9">
                {t(
                  "اكتشف فرصًا عقارية منتقاة للسكن والاستثمار، بمواقع واعدة وخيارات تناسب أهدافك، بمساندة فريق يساعدك على اتخاذ قرار أوضح.",
                  "Explore carefully selected properties for living and investment, in promising locations and with options aligned to your goals—with a team to help you make a clearer decision.",
                )}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-start gap-3">
                <Link
                  to="/properties"
                  className="inline-flex min-h-12 items-center justify-center gap-3 bg-[#29245F] px-6 text-sm font-bold text-[#171441] transition hover:bg-[#C9C6FF] sm:px-8"
                >
                  {t("اكتشف الفرص العقارية", "Explore opportunities")} <span aria-hidden="true">↗</span>
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex min-h-12 items-center justify-center border border-white/40 bg-white/5 px-6 text-sm font-semibold text-white transition hover:border-[#29245F] hover:text-[#C9C6FF] sm:px-8"
                >
                  {t("تعرّف على مشروعاتنا", "Discover our projects")}
                </Link>
              </div>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-5 sm:px-8 sm:pb-8 lg:px-12 lg:pb-10">
            <div className="mx-auto max-w-[1500px] border border-white/20 bg-[#171441]/95 p-4 shadow-2xl backdrop-blur-xl sm:p-5 lg:p-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4 text-right">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.22em] text-[#29245F]">
                    {t("ابحث بذكاء", "SEARCH SMARTER")}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold text-white sm:text-xl">
                    {t("اعثر على فرصة تناسب خطتك", "Find a property that fits your plan")}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLocation("");
                    setType("");
                    setPurpose("all");
                    setBudget("");
                    setBedrooms("");
                    setPayment("");
                  }}
                  className="text-xs font-medium text-white/65 underline underline-offset-4 transition hover:text-[#C9C6FF]"
                >
                  {t("إعادة ضبط الاختيارات", "Reset filters")}
                </button>
              </div>

              <form onSubmit={submitSearch}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("المنطقة", "Location")}
                    <select value={location} onChange={(event) => setLocation(event.target.value)} className={fieldClass}>
                      {cities.map((item) => <option key={item.value} value={item.value}>{t(item.ar, item.en)}</option>)}
                    </select>
                  </label>

                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("نوع العقار", "Property type")}
                    <select value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
                      {types.map((item) => <option key={item.value} value={item.value}>{t(item.ar, item.en)}</option>)}
                    </select>
                  </label>

                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("نوع العملية", "Purpose")}
                    <select value={purpose} onChange={(event) => setPurpose(event.target.value)} className={fieldClass}>
                      {purposes.map((item) => <option key={item.value} value={item.value}>{t(item.ar, item.en)}</option>)}
                    </select>
                  </label>

                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("الميزانية", "Budget")}
                    <select value={budget} onChange={(event) => setBudget(event.target.value)} className={fieldClass}>
                      {budgets.map((item) => <option key={item.value} value={item.value}>{t(item.ar, item.en)}</option>)}
                    </select>
                  </label>

                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("عدد غرف النوم", "Bedrooms")}
                    <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className={fieldClass}>
                      {roomOptions.map((item) => <option key={item.value} value={item.value}>{t(item.ar, item.en)}</option>)}
                    </select>
                  </label>

                  <label className="block text-right text-xs font-semibold text-white/75">
                    {t("نظام الدفع", "Payment plan")}
                    <select value={payment} onChange={(event) => setPayment(event.target.value)} className={fieldClass}>
                      <option value="">{t("كل الأنظمة", "Any plan")}</option>
                      <option value="cash">{t("كاش", "Cash")}</option>
                      <option value="installments">{t("تقسيط", "Installments")}</option>
                      <option value="cash-or-installments">{t("كاش أو تقسيط", "Cash or installments")}</option>
                    </select>
                  </label>
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-2xl text-xs leading-6 text-white/55">
                    {t(
                      "اختار اللي يناسبك من القوائم، ثم اعرض النتائج. تقدر تغيّر اختياراتك في أي وقت.",
                      "Choose your preferences from the lists, then view results. You can change your choices anytime.",
                    )}
                  </p>
                  <button
                    type="submit"
                    className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-3 bg-[#29245F] px-7 text-sm font-bold text-[#171441] transition hover:bg-[#C9C6FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {t("اعرض الفرص المناسبة", "Show matching properties")} <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1500px] gap-5 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-12">
          {[
            { ar: "اختيارات مدروسة", en: "Considered choices", descAr: "خيارات عقارية وفق احتياجاتك", descEn: "Property options shaped around your needs" },
            { ar: "مواقع واعدة", en: "Promising locations", descAr: "اكتشف مناطق للسكن والاستثمار", descEn: "Discover places to live and invest" },
            { ar: "رؤية أوضح", en: "Clearer decisions", descAr: "معلومات تساعدك على المقارنة", descEn: "Information that helps you compare" },
            { ar: "دعم متخصص", en: "Expert support", descAr: "فريق يساعدك في الخطوة التالية", descEn: "A team to guide your next step" },
          ].map((item, index) => (
            <div key={item.en} className="border-t border-[#29245F] bg-white p-5 sm:p-6">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#29245F]">0{index + 1}</p>
              <h3 className="mt-3 text-lg font-semibold">{t(item.ar, item.en)}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{t(item.descAr, item.descEn)}</p>
            </div>
          ))}
        </section>
      </main>
      <Footer />
    </div>
  );
}
