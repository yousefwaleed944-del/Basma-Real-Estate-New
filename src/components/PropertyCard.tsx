
import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ImageOff } from "lucide-react";
import brandLogo from "../assets/future-imprint-logo.png";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

type Props = { property: Property };

export default function PropertyCard({ property }: Props) {
  const { t, direction } = useI18n();
  const [imageFailed, setImageFailed] = useState(false);
  const hasPropertyImage = Boolean(property.image) && !imageFailed;
  const isForSale = property.purpose === "sale";

  return (
    <article
      dir={direction}
      className="group h-full overflow-hidden rounded-[1.35rem] border border-[#E5EAF0] bg-white shadow-[0_10px_32px_rgba(7,29,73,0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[#C8D7E7] hover:shadow-[0_18px_42px_rgba(7,29,73,0.11)]"
    >
      <Link
        to={`/properties/${property.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#EEF2F6]"
        aria-label={`${t("تفاصيل", "Details")} ${property.title}`}
      >
        {hasPropertyImage ? (
          <img
            src={property.image}
            alt={property.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
          />
        ) : (
          <div
            role="img"
            aria-label={t("صورة العقار غير متاحة حاليًا", "Property image is not available")}
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_75%_20%,rgba(23,101,168,0.18),transparent_34%),linear-gradient(145deg,#F5F7FA_0%,#E7EDF4_52%,#D9E2EC_100%)] px-5 text-center"
          >
            <div className="absolute -end-10 -top-12 h-40 w-40 rounded-full border border-[#1765A8]/10" />
            <div className="absolute -start-12 -bottom-16 h-48 w-48 rounded-full border border-[#071D49]/10" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-white/70 text-[#1765A8] shadow-[0_12px_30px_rgba(7,29,73,0.08)]">
              <Building2 size={28} strokeWidth={1.35} />
            </div>
            <img
              src={brandLogo}
              alt=""
              aria-hidden="true"
              className="relative mt-3 max-h-9 max-w-[150px] object-contain opacity-75"
            />
            <span className="relative mt-2 text-[10px] font-medium tracking-wide text-[#52657E]">
              {t("صور العقار قريبًا", "Property photos coming soon")}
            </span>
          </div>
        )}

        {hasPropertyImage && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#071D49]/55 via-transparent to-[#071D49]/5" />
        )}

        <span className="absolute end-4 top-4 rounded-full border border-white/30 bg-[#071D49]/85 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-sm">
          {t(
            isForSale ? "للبيع" : "للإيجار",
            isForSale ? "For sale" : "For rent",
          )}
        </span>

        <span className="absolute bottom-4 start-4 text-[9px] font-semibold tracking-[0.18em] text-[#D5D9DE]">
          BASMA MOSTAQBAL
        </span>
      </Link>

      <div className="flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-xs leading-6 text-[#737987]">
            <span className="me-1 inline-block text-[#1765A8]">●</span>
            {property.location}
          </p>

          <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2 py-1 text-[10px] font-medium text-[#52657E]">
            {t(
              isForSale ? "تمليك" : "إيجار",
              isForSale ? "Ownership" : "Rental",
            )}
          </span>
        </div>

        <h3 className="mt-2 min-h-[3.5rem] text-base font-semibold leading-7 text-[#17243A] sm:text-lg">
          <Link
            to={`/properties/${property.id}`}
            className="transition-colors duration-200 hover:text-[#1765A8]"
          >
            {property.title}
          </Link>
        </h3>

        <div className="mt-4 border-t border-[#E1E5EA] pt-4">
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

        <div className="mt-5 grid grid-cols-3 rounded-xl border border-[#E5EAF0] bg-[#F7F9FB] py-3">
          <div className="px-1 text-center">
            <span className="block text-[10px] leading-5 text-[#737987] sm:text-xs">
              {t("المساحة", "Area")}
            </span>
            <span className="mt-1 block text-sm font-semibold text-[#17243A]">
              {property.area} {t("م²", "m²")}
            </span>
          </div>

          <div className="border-x border-[#E1E5EA] px-1 text-center">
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
            className="flex min-h-11 items-center justify-center gap-1 rounded-full bg-[#071D49] px-2 py-2 text-center text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#123A68] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A6A9AE]"
          >
            {t("تفاصيل العقار", "Property details")}
            <span aria-hidden="true">↗</span>
          </Link>

          <Link
            to="/contact"
            className="flex min-h-11 items-center justify-center rounded-full border border-[#D2D9E2] bg-white px-2 py-2 text-center text-xs font-semibold text-[#17243A] transition-colors duration-200 hover:border-[#1765A8] hover:bg-[#F1F5F9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A6A9AE]"
          >
            {t("طلب معاينة", "Arrange a viewing")}
          </Link>
        </div>
      </div>
    </article>
  );
}
