
import { Link } from "react-router-dom";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

type Props = { property: Property };

export default function PropertyCard({ property }: Props) {
  const { t, direction } = useI18n();
  const isForSale = property.purpose === "sale";

  return (
    <article
      dir={direction}
      className="group h-full overflow-hidden rounded-xl border border-[#E9E5DC] bg-white shadow-[0_4px_18px_rgba(16,26,43,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A46D] hover:shadow-[0_16px_38px_rgba(16,26,43,0.12)]"
    >
      <Link
        to={`/properties/${property.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#F0EEE8]"
        aria-label={`${t("تفاصيل", "Details")} ${property.title}`}
      >
        <img
          src={
            property.image ||
            "https://placehold.co/1200x800?text=Basma+Real+Estate"
          }
          alt={property.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#101A2B]/65 via-transparent to-[#101A2B]/10" />

        <span className="absolute right-4 top-4 rounded-md border border-white/30 bg-[#101A2B]/90 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-sm">
          {t(
            isForSale ? "للبيع" : "للإيجار",
            isForSale ? "For sale" : "For rent",
          )}
        </span>

        <span className="absolute bottom-4 left-4 text-[9px] font-semibold tracking-[0.18em] text-[#E4D2AC]">
          BASMA MOSTAQBAL
        </span>
      </Link>

      <div className="flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-xs leading-6 text-[#737987]">
            <span className="me-1 inline-block text-[#C5A46D]">●</span>
            {property.location}
          </p>

          <span className="shrink-0 rounded-md bg-[#F8F5EE] px-2 py-1 text-[10px] font-medium text-[#8A7044]">
            {t(
              isForSale ? "تمليك" : "إيجار",
              isForSale ? "Ownership" : "Rental",
            )}
          </span>
        </div>

        <h3 className="mt-2 min-h-[3.5rem] text-base font-semibold leading-7 text-[#17243A] sm:text-lg">
          <Link
            to={`/properties/${property.id}`}
            className="transition-colors duration-200 hover:text-[#A7864F]"
          >
            {property.title}
          </Link>
        </h3>

        <div className="mt-4 border-t border-[#E9E5DC] pt-4">
          <p className="text-[11px] font-medium text-[#737987]">
            {t("السعر المعلن", "Listed price")}
          </p>

          <p className="mt-1 flex flex-wrap items-baseline gap-1.5 text-xl font-bold text-[#17243A]">
            {property.price.toLocaleString("en-US")}
            <span className="text-xs font-medium text-[#737987]">
              {t("جنيه", "EGP")}
            </span>
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 rounded-lg border border-[#E9E5DC] bg-[#FAF9F6] py-3">
          <div className="px-1 text-center">
            <span className="block text-[10px] leading-5 text-[#737987] sm:text-xs">
              {t("المساحة", "Area")}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[#17243A]">
              {property.area} {t("م²", "m²")}
            </span>
          </div>

          <div className="border-x border-[#E9E5DC] px-1 text-center">
            <span className="block text-[10px] leading-5 text-[#737987] sm:text-xs">
              {t("غرف النوم", "Bedrooms")}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[#17243A]">
              {property.bedrooms}
            </span>
          </div>

          <div className="px-1 text-center">
            <span className="block text-[10px] leading-5 text-[#737987] sm:text-xs">
              {t("الحمامات", "Bathrooms")}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[#17243A]">
              {property.bathrooms}
            </span>
          </div>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <Link
            to={`/properties/${property.id}`}
            className="flex min-h-11 items-center justify-center gap-1 rounded-md bg-[#17243A] px-2 py-2 text-center text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#243854] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A46D]"
          >
            {t("تفاصيل العقار", "Property details")}
            <span aria-hidden="true">↗</span>
          </Link>

          <Link
            to="/contact"
            className="flex min-h-11 items-center justify-center rounded-md border border-[#C5A46D] bg-white px-2 py-2 text-center text-xs font-semibold text-[#17243A] transition-colors duration-200 hover:bg-[#F8F5EE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A46D]"
          >
            {t("طلب معاينة", "Arrange a viewing")}
          </Link>
        </div>
      </div>
    </article>
  );
}
