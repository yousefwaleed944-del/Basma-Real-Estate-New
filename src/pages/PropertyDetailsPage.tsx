
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import type { Property } from "../features/properties/property.types";
import SocialSharePanel from "../components/SocialSharePanel";
import { useI18n } from "../i18n/I18nContext";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
type ApiUnit = { id: string; title?: string | null; type: string; city: string; address?: string | null; description?: string | null; purpose?: string; price: number | string; areaSqm: number | string; bedrooms: number; bathrooms: number; images?: string[]; finishing?: string | null; installmentText?: string | null; available: boolean; featured?: boolean; createdAt: string };
const mapUnit = (unit: ApiUnit): Property => ({ id: unit.id, title: unit.title || "وحدة عقارية", location: unit.city || "مصر", address: unit.address || undefined, price: Number(unit.price), area: Number(unit.areaSqm), bedrooms: Number(unit.bedrooms || 0), bathrooms: Number(unit.bathrooms || 0), image: unit.images?.[0] || "", images: unit.images || [], purpose: String(unit.purpose || "sale").toLowerCase() === "rent" ? "rent" : "sale", type: ({ APARTMENT: "apartment", VILLA: "villa", DUPLEX: "duplex", PENTHOUSE: "penthouse", TOWNHOUSE: "townhouse", TWIN_HOUSE: "twin-house", RETAIL: "commercial", OFFICE: "commercial", CLINIC: "commercial", LAND: "land", STUDIO: "apartment" } as Record<string, Property["type"]>)[unit.type] || "apartment", status: unit.available ? "available" : "sold", finishing: unit.finishing as Property["finishing"], paymentSystem: unit.installmentText ? "installments" : "cash", paymentPlan: unit.installmentText || undefined, description: unit.description || undefined, featured: unit.featured || false, createdAt: unit.createdAt });

export default function PropertyDetailsPage() {
  const params = useParams<{ idOrSlug?: string; id?: string; propertyId?: string; unitId?: string }>();
  // The app router uses /properties/:idOrSlug and /projects/:idOrSlug.
  const id = params.idOrSlug ?? params.id ?? params.propertyId ?? params.unitId;
  const { direction } = useI18n();
  const [property, setProperty] = useState<Property | undefined>();
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setProperty(undefined);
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
      .then((unit) => {
        if (active) { setProperty(mapUnit(unit)); setActiveImage(0); }
      })
      .catch(() => {
        if (active) setProperty(undefined);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="min-h-screen bg-[#F7F7FB] p-16 text-center text-[#171441]">جارٍ تحميل بيانات العقار...</div>;

  if (!property) {
    return (
      <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]">
        <Navbar />
        <main className="mx-auto max-w-4xl px-5 py-24 text-center">
          <h1 className="text-3xl font-black text-slate-900">
            العقار غير موجود
          </h1>
          <p className="mt-4 text-slate-600">
            العقار المطلوب غير موجود ضمن العقارات المنشورة حاليًا.
          </p>
          <Link
            to="/properties"
            className="mt-6 inline-block rounded-lg bg-[#29245F] px-5 py-3 font-bold text-white"
          >
            العودة للعقارات
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-10">
        <Link
          to="/properties"
          className="text-sm font-bold text-[#29245F] hover:text-[#171441]"
        >
          ← العودة إلى العقارات
        </Link>

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
          <div className="min-w-0">
            <img
              src={property.images?.[activeImage] || property.image || "https://placehold.co/1200x800?text=Basma+Real+Estate"}
              alt={property.title}
              fetchPriority="high"
              className="h-72 w-full rounded-2xl bg-white object-cover shadow-sm sm:h-[460px]"
            />
            {(property.images?.length || 0) > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {property.images!.map((image, index) => (
                  <button key={`${image}-${index}`} type="button" onClick={() => setActiveImage(index)} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={activeImage === index} className={`overflow-hidden rounded-xl border-2 bg-white ${activeImage === index ? "border-[#29245F]" : "border-transparent"}`}>
                    <img src={image} alt={`${property.title} - ${index + 1}`} loading="lazy" className="h-20 w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="rounded-2xl border border-[#E8E7F2] bg-white p-6 shadow-sm md:p-8">
            <span className="rounded-full bg-[#F0EFFB] px-3 py-2 text-sm font-bold text-[#29245F]">
              {property.purpose === "sale" ? "للبيع" : "للإيجار"}
            </span>

            <h1 className="mt-5 text-3xl font-black leading-tight text-slate-900">
              {property.title}
            </h1>

            <p className="mt-3 text-slate-500">
              {property.location}
            </p>

            <p className="mt-6 text-3xl font-black text-[#29245F]">
              {property.price.toLocaleString("en-US")} جنيه
            </p>

            {property.address && <p className="mt-2 text-sm leading-7 text-slate-600">{property.address}</p>}
            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F7F7FB] p-4">
                <p className="text-sm text-slate-500">المساحة</p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {property.area} م²
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F7FB] p-4">
                <p className="text-sm text-slate-500">غرف النوم</p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {property.bedrooms}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F7FB] p-4">
                <p className="text-sm text-slate-500">الحمامات</p>
                <p className="mt-2 text-lg font-bold text-slate-900">{property.bathrooms}</p>
              </div>
              {property.finishing && <div className="rounded-xl bg-[#F7F7FB] p-4"><p className="text-sm text-slate-500">التشطيب</p><p className="mt-2 text-lg font-bold text-slate-900">{property.finishing}</p></div>}
            </div>
            {property.description && <div className="mt-7 border-t border-slate-100 pt-5"><h2 className="text-lg font-bold">تفاصيل العقار</h2><p className="mt-3 whitespace-pre-line leading-8 text-slate-600">{property.description}</p></div>}
            {property.paymentPlan && <div className="mt-5 rounded-xl bg-[#F7F7FB] p-4"><h2 className="font-bold">تفاصيل التقسيط</h2><p className="mt-2 whitespace-pre-line leading-7 text-slate-600">{property.paymentPlan}</p></div>}

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `أرغب في الاستفسار عن العقار: ${property.title} - ${property.location}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="mt-7 block rounded-xl bg-[#29245F] px-5 py-4 text-center font-bold text-white transition hover:bg-[#171441]"
            >
              استفسر عن العقار عبر WhatsApp
            </a>

            <p className="mt-4 text-xs leading-6 text-slate-500">
              الأسعار والمعلومات المعروضة مقدمة من بيانات الوحدة المسجلة في قاعدة البيانات.
            </p>
          </section>
        </div>
        <SocialSharePanel property={property} />
      </main>

      <Footer />
    </div>
  );
}
