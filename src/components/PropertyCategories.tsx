import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";

const categories = [
  { ar: "شقق سكنية", en: "Apartments", image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=85" },
  { ar: "فلل مستقلة", en: "Villas", image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=85" },
  { ar: "وحدات تجارية", en: "Commercial", image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85" },
  { ar: "مكاتب إدارية", en: "Offices", image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=85" },
  { ar: "بيوت ساحلية", en: "Coastal homes", image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=800&q=85" },
  { ar: "استثمار عقاري", en: "Investment", image: "https://images.unsplash.com/photo-1460472178825-e5240623afd5?auto=format&fit=crop&w=800&q=85" },
];

export default function PropertyCategories() {
  const { t, direction } = useI18n();
  return (
    <section dir={direction} className="bg-white px-5 py-14 sm:px-8 md:py-20 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex items-end justify-between gap-5">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.28em] text-[#29245F]">{t("اكتشف حسب الفئة", "EXPLORE BY CATEGORY")}</p>
            <h2 className="mt-3 text-3xl font-medium tracking-tight text-[#171441] sm:text-4xl">{t("مساحات تناسب أسلوبك", "Find your kind of space")}</h2>
          </div>
          <Link to="/properties" className="hidden border-b border-[#29245F] pb-2 text-xs font-semibold sm:block">{t("كل العقارات", "All properties")} ↗</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((category, index) => (
            <Link key={category.en} to={`/properties?type=${encodeURIComponent(category.en.toLowerCase())}`} className="group relative isolate min-h-[220px] overflow-hidden bg-[#171441] sm:min-h-[250px]">
              <img src={category.image} alt={t(category.ar, category.en)} loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171441]/90 via-[#171441]/20 to-transparent" />
              <span className="absolute left-3 top-3 text-[9px] tracking-[0.18em] text-white/65">0{index + 1}</span>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="text-sm font-medium text-white sm:text-base">{t(category.ar, category.en)}</h3>
                <div className="mt-3 flex items-center justify-between border-t border-white/25 pt-3 text-[10px] text-white/70">
                  <span>{t("استكشف", "Explore")}</span><span className="text-[#C9C6FF]">↗</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
