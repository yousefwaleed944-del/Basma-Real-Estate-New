
import { useMemo, useState } from "react";

import {
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
  Check,
} from "lucide-react";

import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
} from "react-icons/fa6";

import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

type Props = {
  property: Property;
};

export default function SocialSharePanel({ property }: Props) {
  const { language, direction, t } = useI18n();

  const [status, setStatus] = useState("");

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "";

  const url = `${origin}/properties/${encodeURIComponent(
    String(property.id)
  )}`;

  // Property Share Caption
  const caption = useMemo(() => {
    const price = new Intl.NumberFormat(
      language === "ar" ? "ar-EG" : "en-US"
    ).format(Number(property.price ?? 0));

    return language === "ar"
      ? `🏡 ${property.title || "عقار من بصمة مستقبل"}
📍 ${property.location || "مصر"}
📐 المساحة: ${property.area ?? "—"} م²
🛏️ غرف النوم: ${property.bedrooms ?? "—"}
💰 السعر: ${price} جنيه

شاهد التفاصيل وتواصل مع بصمة مستقبل:
${url}

#بصمة_مستقبل #عقارات`
      : `🏡 ${property.title || "Basma Mostaqbal Property"}
📍 ${property.location || "Egypt"}
📐 Area: ${property.area ?? "—"} m²
🛏️ Bedrooms: ${property.bedrooms ?? "—"}
💰 Price: EGP ${price}

View details and contact Basma Mostaqbal:
${url}

#BasmaMostaqbal #RealEstate`;
  }, [property, language, url]);

  // Copy Text
  async function copyText(
    value: string,
    successMessage: string
  ) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(successMessage);
    } catch {
      setStatus(
        t(
          "تعذر النسخ تلقائيًا. انسخ الرابط من شريط العنوان.",
          "Copy failed. Please copy the URL from the address bar."
        )
      );
    }
  }

  // Native Share
  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: property.title || "Basma Mostaqbal",
          text: caption,
          url,
        });

        setStatus(
          t(
            "تم فتح نافذة المشاركة.",
            "Share sheet opened."
          )
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.name !== "AbortError"
        ) {
          setStatus(
            t(
              "تعذرت المشاركة من هذا المتصفح.",
              "Sharing is unavailable in this browser."
            )
          );
        }
      }
    } else {
      await copyText(
        caption,
        t(
          "تم نسخ وصف العقار والرابط.",
          "Property caption and link copied."
        )
      );
    }
  }

  // Instagram
  async function openInstagram() {
    await copyText(
      caption,
      t(
        "تم نسخ وصف العقار. الصقه في منشور Instagram.",
        "Caption copied. Paste it into your Instagram post."
      )
    );

    window.open(
      "https://www.instagram.com/",
      "_blank",
      "noopener,noreferrer"
    );
  }

  // Social Sharing Links
  const shareLinks = [
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        url
      )}`,
      Icon: FaFacebookF,
      className:
        "bg-[#1877F2] hover:bg-[#1264D8]",
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(
        caption
      )}`,
      Icon: MessageCircle,
      className:
        "bg-[#25D366] hover:bg-[#1EBA59]",
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(
        url
      )}&text=${encodeURIComponent(caption)}`,
      Icon: Send,
      className:
        "bg-[#229ED9] hover:bg-[#168BC4]",
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        caption
      )}&url=${encodeURIComponent(url)}`,
      Icon: FaXTwitter,
      className:
        "bg-black hover:bg-[#292929]",
    },
  ];

  return (
    <section
      dir={direction}
      className="rounded-3xl border border-[#E5E4F0] bg-white p-5 shadow-sm md:p-6"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFFB] text-[#29245F]">
          <Share2 size={22} />
        </span>

        <div>
          <h2 className="text-xl font-black text-[#171441]">
            Basma Smart Share
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {t(
              "شارك رابط العقار ووصفه مباشرة على منصات التواصل.",
              "Share this property's link and details on social platforms."
            )}
          </p>
        </div>
      </div>

      {/* Caption Preview */}
      <label className="mt-5 block text-sm font-bold text-slate-700">
        {t(
          "معاينة النص الذي سيتم مشاركته",
          "Share caption preview"
        )}
      </label>

      <textarea
        readOnly
        value={caption}
        rows={5}
        className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-7 text-slate-700 outline-none focus:border-[#29245F]"
      />

      {/* Social Buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {shareLinks.map(
          ({ label, href, Icon, className }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Share on ${label}`}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 ${className}`}
            >
              <Icon size={18} />
              {label}
            </a>
          )
        )}

        {/* Instagram */}
        <button
          type="button"
          onClick={() => void openInstagram()}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FCAF45] via-[#E1306C] to-[#833AB4] px-3 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:opacity-90"
        >
          <FaInstagram size={18} />
          Instagram
        </button>

        {/* Copy Link */}
        <button
          type="button"
          onClick={() =>
            void copyText(
              url,
              t(
                "تم نسخ رابط العقار.",
                "Property link copied."
              )
            )
          }
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCD9F0] px-3 py-3 text-sm font-bold text-[#29245F] transition hover:bg-[#F7F6FE]"
        >
          <Link2 size={17} />
          {t("نسخ الرابط", "Copy link")}
        </button>

        {/* Copy Caption */}
        <button
          type="button"
          onClick={() =>
            void copyText(
              caption,
              t(
                "تم نسخ النص والرابط.",
                "Caption and link copied."
              )
            )
          }
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DCD9F0] px-3 py-3 text-sm font-bold text-[#29245F] transition hover:bg-[#F7F6FE]"
        >
          <Copy size={17} />
          {t("نسخ الوصف", "Copy caption")}
        </button>

        {/* Native Share */}
        <button
          type="button"
          onClick={() => void nativeShare()}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#29245F] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#171441]"
        >
          <Share2 size={17} />
          {t("مشاركة", "Share")}
        </button>
      </div>

      {/* Status Message */}
      {status && (
        <p
          role="status"
          className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700"
        >
          <Check size={16} />
          {status}
        </p>
      )}

      {/* Information */}
      <p className="mt-4 text-xs leading-6 text-slate-500">
        {t(
          "المشاركة على Facebook وWhatsApp وTelegram وX تفتح نافذة المشاركة بالرابط والوصف. في Instagram يتم نسخ الوصف وفتح التطبيق لتلصقه بنفسك؛ النشر التلقائي يحتاج تكاملًا رسميًا.",
          "Facebook, WhatsApp, Telegram and X open their sharing dialogs. For Instagram, the caption is copied and the app opens for manual pasting. Automatic publishing requires official integration."
        )}
      </p>
    </section>
  );
}
