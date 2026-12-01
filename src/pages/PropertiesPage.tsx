import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

const fieldClass =
  "mt-2 min-h-[48px] w-full appearance-none border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/10";

const propertyTypes = [
  { value: "all", label: "كل أنواع العقارات" },
  { value: "apartment", label: "شقة" },
  { value: "villa", label: "فيلا" },
  { value: "duplex", label: "دوبلكس" },
  { value: "penthouse", label: "بنتهاوس" },
  { value: "townhouse", label: "تاون هاوس" },
  { value: "twin-house", label: "توين هاوس" },
  { value: "commercial", label: "محلات تجارية" },
  { value: "clinic", label: "عيادات طبية" },
  { value: "office", label: "مكاتب إدارية" },
  { value: "land", label: "أرض" },
];

const paymentSystems = [
  { value: "all", label: "كل أنظمة الدفع" },
  { value: "cash", label: "كاش" },
  { value: "installments", label: "تقسيط" },
  { value: "cash-or-installments", label: "كاش أو تقسيط" },
];

const finishingOptions = [
  { value: "all", label: "كل أنواع التشطيب" },
  { value: "core-and-shell", label: "بدون تشطيب" },
  { value: "semi-finished", label: "نصف تشطيب" },
  { value: "finished", label: "تشطيب كامل" },
];

const bedroomOptions = [
  { value: "all", label: "كل أعداد الغرف" },
  { value: "1", label: "غرفة واحدة" },
  { value: "2", label: "غرفتان" },
  { value: "3", label: "3 غرف" },
  { value: "4plus", label: "4 غرف أو أكثر" },
];

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

type ApiUnit = {
  id: string;
  projectId?: string | null;
  title?: string | null;
  type: string;
  city: string;
  address?: string | null;
  description?: string | null;
  purpose?: string | null;
  rentalType?: string | null;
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

// The API/database may return enum values in uppercase or with underscores.
const normalizeFinishing = (value?: string | null): Property["finishing"] => {
  const normalized = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-")
    .replace(/\s+/g, "-");

  const aliases: Record<string, NonNullable<Property["finishing"]>> = {
    "core-and-shell": "core-and-shell",
    "semi-finished": "semi-finished",
    finished: "finished",
    furnished: "furnished",
  };

  return aliases[normalized];
};

type PropertyWithRentalType = Property & { rentalType?: "FURNISHED" | "NEW_LAW" };

const normalizeRentalType = (value?: string | null): PropertyWithRentalType["rentalType"] => {
  const normalized = String(value || "").trim().toUpperCase().replace(/-/g, "_");
  return normalized === "FURNISHED" || normalized === "NEW_LAW" ? normalized : undefined;
};

const mapUnit = (unit: ApiUnit): PropertyWithRentalType => {
  const normalizedPurpose = String(unit.purpose || "sale").trim().toLowerCase();
  const isRental = normalizedPurpose === "rent";

  return {
    id: unit.id,
    projectId: unit.projectId || undefined,
    unitType: unit.type,
    title: unit.title || "وحدة عقارية",
    location: unit.city || "مصر",
    address: unit.address || undefined,
    price: Number(unit.price),
    area: Number(unit.areaSqm),
    bedrooms: Number(unit.bedrooms || 0),
    bathrooms: Number(unit.bathrooms || 0),
    image: unit.images?.[0] || "",
    images: unit.images || [],
    purpose: isRental ? "rent" : "sale",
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
    } as Record<string, Property["type"]>)[String(unit.type || "").toUpperCase()] || "apartment",
    status: unit.available ? "available" : "sold",
    finishing: normalizeFinishing(unit.finishing),
    rentalType: isRental ? normalizeRentalType(unit.rentalType) : undefined,
    paymentSystem: unit.installmentText ? "installments" : "cash",
    paymentPlan: unit.installmentText || undefined,
    description: unit.description || undefined,
    featured: unit.featured || false,
    createdAt: unit.createdAt,
  };
};

export default function PropertiesPage() {
  const { language, direction, t } = useI18n();
  const location = useLocation();
  const isArabic = language === "ar";
  const optionTranslations: Record<string, string> = {
    "كل المدن": "All cities",
    "القاهرة الجديدة": "New Cairo",
    "مدينة الشروق": "El Shorouk City",
    "الشيخ زايد": "Sheikh Zayed",
    "كل أنواع العقارات": "All property types",
    "شقة": "Apartment", "فيلا": "Villa", "دوبلكس": "Duplex",
    "بنتهاوس": "Penthouse", "تاون هاوس": "Townhouse",
    "توين هاوس": "Twin house", "محلات تجارية": "Retail shops",
    "عيادات طبية": "Medical clinics", "مكاتب إدارية": "Administrative offices",
    "أرض": "Land", "كل أنظمة الدفع": "All payment methods",
    "كاش": "Cash", "تقسيط": "Installments",
    "كاش أو تقسيط": "Cash or installments",
    "كل أنواع التشطيب": "All finishing types",
    "بدون تشطيب": "Core and shell", "نصف تشطيب": "Semi-finished",
    "تشطيب كامل": "Fully finished", "مفروش": "Furnished",
    "كل أعداد الغرف": "Any number of bedrooms",
    "غرفة واحدة": "1 bedroom", "غرفتان": "2 bedrooms",
    "3 غرف": "3 bedrooms", "4 غرف أو أكثر": "4+ bedrooms",
  };

  const optionLabel = (label: string) =>
    isArabic ? label : optionTranslations[label] ?? label;

  const [properties, setProperties] = useState<PropertyWithRentalType[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => { let active = true; fetch(`${API_BASE}/api/units`).then(async response => { const data = await response.json().catch(() => ({})) as { items?: ApiUnit[]; message?: string }; if (!response.ok) throw new Error(data.message || "تعذر تحميل العقارات."); return data.items || []; }).then(items => { if (active) setProperties(items.map(mapUnit)); }).catch(error => { if (active) setLoadError(error instanceof Error ? error.message : "تعذر تحميل العقارات."); }).finally(() => { if (active) setLoadingProperties(false); }); return () => { active = false; }; }, []);

  // Start with neutral filters so every available property is shown on first visit.
  const initialParams = new URLSearchParams(window.location.search);
  const initialPurpose = initialParams.get("purpose");
  const initialType = initialParams.get("type");
  const initialRentalType = initialParams.get("rentalType") || "";
  const [purpose, setPurpose] = useState(initialPurpose === "sale" || initialPurpose === "rent" ? initialPurpose : "all");
  const [rentalType, setRentalType] = useState(initialRentalType);
  const [city, setCity] = useState("");
  const [type, setType] = useState(initialType || "all");
  const [projectId, setProjectId] = useState(initialParams.get("projectId") || "");
  const [project, setProject] = useState(initialParams.get("project") || "all");
  const [stage, setStage] = useState("all");
  const [model, setModel] = useState("all");
  const [paymentSystem, setPaymentSystem] = useState(initialParams.get("payment") || "all");
  const [finishing, setFinishing] = useState(initialParams.get("finishing") || "all");
  const [bedrooms, setBedrooms] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minArea, setMinArea] = useState("");
  const [maxArea, setMaxArea] = useState("");
  const [sort, setSort] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  useEffect(() => {
  const params = new URLSearchParams(location.search);

  setPurpose(
    params.get("purpose") === "sale" ||
    params.get("purpose") === "rent"
      ? params.get("purpose")!
      : "all"
  );

  setType(params.get("type") || "all");
  setPaymentSystem(params.get("payment") || "all");
  setFinishing(params.get("finishing") || "all");
  setProjectId(params.get("projectId") || "");
  setProject(params.get("project") || "all");

  setCurrentPage(1);
}, [location.search]);
  const pageSize = 12;

  const availableCities = useMemo(() => {
    const values = properties.map((property) => property.location.trim()).filter(Boolean);
    return [...new Set(values)].sort((a, b) => a.localeCompare(b, isArabic ? "ar" : "en"));
  }, [properties, isArabic]);

  const availableProjects = useMemo(() => {
    const values = properties
      .filter((property) => !city || property.location === city)
      .map((property) => property.projectName)
      .filter((value): value is string => Boolean(value));
    return [...new Set(values)];
  }, [properties, city]);

  const availableStages = useMemo(() => {
    const values = properties
      .filter((property) => project === "all" || property.projectName === project)
      .map((property) => property.stage)
      .filter((value): value is string => Boolean(value));
    return [...new Set(values)];
  }, [properties, project]);

  const availableModels = useMemo(() => {
    const values = properties
      .filter((property) => project === "all" || property.projectName === project)
      .filter((property) => stage === "all" || property.stage === stage)
      .map((property) => property.model)
      .filter((value): value is string => Boolean(value));
    return [...new Set(values)];
  }, [properties, project, stage]);

  const filteredProperties = useMemo(() => {
    const result = properties.filter((property) => {
      const matchesPurpose = purpose === "all" || property.purpose === purpose;
      const matchesRentalType = !rentalType || property.rentalType === rentalType;
      const matchesCity = !city || property.location === city;
      const matchesType = type === "all" ||
        (type === "clinic" ? property.unitType === "CLINIC" :
         type === "office" ? property.unitType === "OFFICE" :
         type === "commercial" ? ["RETAIL", "OFFICE", "CLINIC"].includes(property.unitType || "") :
         property.type === type);
      const matchesProject = projectId ? property.projectId === projectId : project === "all" || property.projectName === project;
      const matchesStage = stage === "all" || property.stage === stage;
      const matchesModel = model === "all" || property.model === model;
      const matchesPayment =
        paymentSystem === "all" || property.paymentSystem === paymentSystem ||
        (paymentSystem === "cash-or-installments" &&
          ["cash", "installments", "cash-or-installments"].includes(property.paymentSystem || ""));
      const matchesFinishing = finishing === "all" || property.finishing === finishing;
      const matchesBedrooms =
        bedrooms === "all" ||
        (bedrooms === "4plus"
          ? property.bedrooms >= 4
          : property.bedrooms === Number(bedrooms));
      const matchesMinPrice = minPrice === "" || property.price >= Number(minPrice);
      const matchesMaxPrice = maxPrice === "" || property.price <= Number(maxPrice);
      const matchesMinArea = minArea === "" || property.area >= Number(minArea);
      const matchesMaxArea = maxArea === "" || property.area <= Number(maxArea);

      return (
        matchesPurpose &&
        matchesRentalType &&
        matchesCity &&
        matchesType &&
        matchesProject &&
        matchesStage &&
        matchesModel &&
        matchesPayment &&
        matchesFinishing &&
        matchesBedrooms &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesMinArea &&
        matchesMaxArea
      );
    });

    if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
    else if (sort === "area-asc") result.sort((a, b) => a.area - b.area);
    else if (sort === "area-desc") result.sort((a, b) => b.area - a.area);
    else result.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    return result;
  }, [
    properties, purpose, rentalType, city, type, project, projectId, stage, model, paymentSystem, finishing,
    bedrooms, minPrice, maxPrice, minArea, maxArea, sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / pageSize));
  const visibleProperties = filteredProperties.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setCurrentPage(1); }, [
    purpose, rentalType, city, type, project, projectId, stage, model, paymentSystem, finishing,
    bedrooms, minPrice, maxPrice, minArea, maxArea, sort,
  ]);

  const resetFilters = () => {
    setCurrentPage(1);
    setPurpose("all");
    setRentalType("");
    setCity("");
    setType("all");
    setProject("all");
    setProjectId("");
    setStage("all");
    setModel("all");
    setPaymentSystem("all");
    setFinishing("all");
    setBedrooms("all");
    setMinPrice("");
    setMaxPrice("");
    setMinArea("");
    setMaxArea("");
    setSort("newest");
  };

  return (
    <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#071D49]">
      <Navbar />

      <section className="bg-[#071D49] px-5 py-12 text-white md:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#071D49]">
            BASMA MOSTAQBAL · REAL ESTATE
          </p>
          <h1 className="mt-4 text-3xl font-semibold md:text-5xl">{t('ابحث عن عقارك', 'Find Your Property')}</h1>
          <p className="mt-4 max-w-2xl leading-8 text-white/80">
            {t('اختار مواصفات العقار من القوائم، وقارن بين الخيارات المناسبة لاحتياجاتك.', 'Choose your property preferences and compare options that fit your needs.')}
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 py-8 md:py-10">
        <form onSubmit={(event) => event.preventDefault()} className="border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">{t('حدد مواصفات عقارك', 'Set Your Property Preferences')}</h2>
              <p className="mt-1 text-sm text-slate-500">{t('كل الاختيارات هنا بتفلتر النتائج مباشرةً', 'All selections filter results instantly')}</p>
            </div>
            <button type="button" onClick={resetFilters} className="text-sm font-semibold text-[#071D49] underline underline-offset-4 hover:text-[#071D49]">
              {t('إعادة ضبط البحث', 'Reset Filters')}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-semibold text-slate-600">
              {t('المدينة', 'City')}
              <select value={city} onChange={(event) => { setCity(event.target.value); setProject("all"); }} className={fieldClass}>
                <option value="">{t("كل المدن", "All cities")}</option>
                {availableCities.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('نوع العقار', 'Property Type')}
              <select value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
                {propertyTypes.map((item) => <option key={item.value} value={item.value}>{optionLabel(item.label)}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('نوع العملية', 'Purpose')}
              <select value={purpose} onChange={(event) => { setPurpose(event.target.value); if (event.target.value !== "rent") setRentalType(""); }} className={fieldClass}>
                <option value="all">{t('شراء أو إيجار', 'Buy or Rent')}</option>
                <option value="sale">{t('شراء', 'Buy')}</option>
                <option value="rent">{t('إيجار', 'Rent')}</option>
              </select>
            </label>

            {purpose === "rent" && (
              <label className="text-sm font-semibold text-slate-600">
                {t('نوع الإيجار', 'Rental Type')}
                <select value={rentalType} onChange={(event) => setRentalType(event.target.value)} className={fieldClass}>
                  <option value="">{t('كل أنواع الإيجار', 'All rental types')}</option>
                  <option value="FURNISHED">{t('إيجار مفروش', 'Furnished rental')}</option>
                  <option value="NEW_LAW">{t('إيجار قانون جديد', 'New-law rental')}</option>
                </select>
              </label>
            )}

            <label className="text-sm font-semibold text-slate-600">
              {t('المشروع', 'Project')}
              <select value={project} onChange={(event) => { setProject(event.target.value); setStage("all"); setModel("all"); }} className={fieldClass}>
                <option value="all">{t('كل المشروعات', 'All projects')}</option>
                {availableProjects.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('المرحلة', 'Stage')}
              <select value={stage} onChange={(event) => { setStage(event.target.value); setModel("all"); }} className={fieldClass}>
                <option value="all">{t('كل المراحل', 'All stages')}</option>
                {availableStages.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('الموديل', 'Model')}
              <select value={model} onChange={(event) => setModel(event.target.value)} className={fieldClass}>
                <option value="all">{t('كل الموديلات', 'All models')}</option>
                {availableModels.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('نظام الدفع', 'Payment Method')}
              <select value={paymentSystem} onChange={(event) => setPaymentSystem(event.target.value)} className={fieldClass}>
                {paymentSystems.map((item) => <option key={item.value} value={item.value}>{optionLabel(item.label)}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('نوع التشطيب', 'Finishing')}
              <select value={finishing} onChange={(event) => setFinishing(event.target.value)} className={fieldClass}>
                {finishingOptions.map((item) => <option key={item.value} value={item.value}>{optionLabel(item.label)}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('عدد الغرف', 'Bedrooms')}
              <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className={fieldClass}>
                {bedroomOptions.map((item) => <option key={item.value} value={item.value}>{optionLabel(item.label)}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              {t('أقل سعر (جنيه)', 'Minimum Price (EGP)')}
              <input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="من" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-600">
              {t('أعلى سعر (جنيه)', 'Maximum Price (EGP)')}
              <input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="إلى" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-600">
              {t('أقل مساحة (م²)', 'Minimum Area (m²)')}
              <input type="number" min="0" value={minArea} onChange={(event) => setMinArea(event.target.value)} placeholder="من" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-600">
              {t('أكبر مساحة (م²)', 'Maximum Area (m²)')}
              <input type="number" min="0" value={maxArea} onChange={(event) => setMaxArea(event.target.value)} placeholder="إلى" className={fieldClass} />
            </label>

            <label className="text-sm font-semibold text-slate-600 sm:col-span-2 lg:col-span-3">
              {t('ترتيب النتائج', 'Sort Results')}
              <select value={sort} onChange={(event) => setSort(event.target.value)} className={fieldClass}>
                <option value="newest">{t('الأحدث', 'Newest')}</option>
                <option value="price-asc">{t('السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
                <option value="price-desc">{t('السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
                <option value="area-asc">{t('المساحة: من الأصغر للأكبر', 'Area: Small to Large')}</option>
                <option value="area-desc">{t('المساحة: من الأكبر للأصغر', 'Area: Large to Small')}</option>
              </select>
            </label>

            <div className="flex items-end">
              <button type="submit" className="min-h-[48px] w-full bg-[#071D49] px-6 py-3 font-bold text-white transition hover:bg-[#071D49] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#071D49]">
                {t('بحث عن العقارات', 'Search Properties')}
              </button>
            </div>
          </div>
        </form>

        <div id="properties-results" className="my-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">{t('العقارات المتاحة', 'Available Properties')}</h2>
          <p className="text-sm text-slate-500">{t("عدد النتائج:", "Results:")} {filteredProperties.length}</p>
        </div>

        {loadingProperties ? <p className="col-span-full py-12 text-center text-slate-500">جارٍ تحميل العقارات...</p> : loadError ? <p role="alert" className="col-span-full py-12 text-center text-red-600">{loadError}</p> : filteredProperties.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProperties.map((property) => (
              <div key={property.id} className="flex flex-col">
                <PropertyCard property={property} />
                <Link to={`/properties/${property.id}`} className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-center font-bold text-slate-800 transition hover:border-[#071D49] hover:text-[#071D49]">
                  {t('عرض التفاصيل', 'View Details')}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="text-xl font-bold text-slate-800">{t('لا توجد عقارات مطابقة', 'No Matching Properties')}</h3>
            <p className="mt-2 text-slate-500">{t('جرّب تغيير بعض الاختيارات أو أعد ضبط البحث.', 'Try changing your filters or reset your search.')}</p>
            <button type="button" onClick={resetFilters} className="mt-5 bg-[#071D49] px-5 py-3 font-bold text-white">
              {t('إعادة ضبط البحث', 'Reset Filters')}
            </button>
          </div>
        )}

        {!loadingProperties && !loadError && filteredProperties.length > pageSize && (
          <nav aria-label={t("صفحات العقارات", "Property pages")} className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => { setCurrentPage((page) => Math.max(1, page - 1)); document.getElementById("properties-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >{t("السابق", "Previous")}</button>
            <span className="text-sm text-slate-600">{t("صفحة", "Page")} {currentPage} {t("من", "of")} {totalPages}</span>
            <button
              type="button"
              onClick={() => { setCurrentPage((page) => Math.min(totalPages, page + 1)); document.getElementById("properties-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
              disabled={currentPage >= totalPages}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >{t("التالي", "Next")}</button>
          </nav>
        )}
      </main>

      <Footer />
    </div>
  );
}
