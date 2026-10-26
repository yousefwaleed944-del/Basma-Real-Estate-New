import { Link } from "react-router-dom";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

type Props = { property: Property };

export default function PropertyCard({ property }: Props) {
  const { t, direction } = useI18n();
  const isForSale = property.purpose === "sale";
  return (
    <article dir={direction} className="group border border-[#E5E4F0] bg-white transition duration-500 hover:-translate-y-1 hover:border-[#29245F] hover:shadow-[0_22px_60px_rgba(16,24,32,0.09)]">
      <Link to={`/properties/${property.id}`} className="relative block aspect-[4/3] overflow-hidden bg-[#E5E4F0]" aria-label={`${t("تفاصيل", "Details")} ${property.title}`}>
        <img src={property.image || "https://placehold.co/1200x800?text=Basma+Real+Estate"} alt={property.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171441]/50 via-transparent to-transparent" />
        <span className="absolute right-4 top-4 border border-white/50 bg-[#171441]/75 px-3 py-2 text-[10px] text-white backdrop-blur">{t(isForSale ? "للبيع" : "للإيجار", isForSale ? "For sale" : "For rent")}</span>
        <span className="absolute bottom-4 left-4 text-[9px] font-medium tracking-[0.22em] text-[#C9C6FF]">BASMA MOSTAQBAL</span>
      </Link>
      <div className="p-5 sm:p-6">
        <p className="text-xs text-slate-500">{property.location}</p>
        <h3 className="mt-3 min-h-12 text-lg font-medium leading-7 text-[#171441]">
          <Link to={`/properties/${property.id}`} className="text-[#171441] transition hover:text-[#29245F]">{property.title}</Link>
        </h3>
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#E5E4F0] pt-4">
          <div>
            <p className="text-[10px] text-slate-500">{t("السعر المعلن", "Listed price")}</p>
            <p className="mt-1 text-xl font-medium text-[#171441]">{property.price.toLocaleString("en-US")} <span className="text-xs text-slate-500">{t("جنيه", "EGP")}</span></p>
          </div>
          <span className="text-[10px] text-[#29245F]">{t(isForSale ? "فرصة للتمليك" : "متاح للإيجار", isForSale ? "For ownership" : "For rent")}</span>
        </div>
        <div className="mt-5 grid grid-cols-3 border-y border-[#E5E4F0] py-3 text-center">
          <div><span className="block text-xs text-slate-500">{t("المساحة", "Area")}</span><span className="mt-1 block text-sm font-medium text-[#171441]">{property.area} م²</span></div>
          <div className="border-x border-[#E5E4F0]"><span className="block text-xs text-slate-500">{t("غرف النوم", "Bedrooms")}</span><span className="mt-1 block text-sm font-medium text-[#171441]">{property.bedrooms}</span></div>
          <div><span className="block text-xs text-slate-500">{t("نوع العرض", "Listing")}</span><span className="mt-1 block text-sm font-medium text-[#171441]">{t(isForSale ? "تمليك" : "إيجار", isForSale ? "Sale" : "Rent")}</span></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link to={`/properties/${property.id}`} className="flex min-h-11 items-center justify-center bg-[#171441] px-2 text-xs font-semibold text-white transition hover:bg-[#29245F]">{t("تفاصيل العقار", "Property details")} ↗</Link>
          <Link to="/contact" className="flex min-h-11 items-center justify-center border border-[#29245F] px-2 text-xs font-semibold text-[#171441] transition hover:bg-[#F1F0FF]">{t("طلب معاينة", "Arrange a viewing")}</Link>
        </div>
      </div>
    </article>
  );
}
