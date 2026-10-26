import { useMemo, useState } from "react";
import {
  Copy,
  Download,
  Camera,
  MessageCircle,
  Send,
  Share2,
  Globe,
} from "lucide-react";
import type { Property } from "../features/properties/property.types";
import { useI18n } from "../i18n/I18nContext";

type Props = {
  property: Property;
};

export default function SocialSharePanel({ property }: Props) {
  const { language, direction, t } = useI18n();
  const [message, setMessage] = useState("");

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/properties/${encodeURIComponent(String(property.id))}`;

  const caption = useMemo(() => {
    const title = property.title ?? "";
    const price = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US").format(
      Number(property.price ?? 0),
    );
    const area = property.area ?? "-";
    const rooms = property.bedrooms ?? "-";

    return language === "ar"
      ? `🏡 ${title}\n📍 ${property.location}\n📐 المساحة: ${area} م² | 🛏️ غرف النوم: ${rooms}\n💰 السعر: ${price} جنيه\n\nللتفاصيل والاستفسار: ${url}\n#بصمة_المستقبل #عقارات`
      : `🏡 ${title}\n📍 ${property.location}\n📐 Area: ${area} m² | 🛏️ Bedrooms: ${rooms}\n💰 Price: EGP ${price}\n\nDetails and inquiries: ${url}\n#BasmaMostaqbal #RealEstate`;
  }, [property, language, url]);

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      setMessage(t("تم نسخ الوصف والرابط.", "Caption and link copied."));
    } catch {
      setMessage(
        t(
          "تعذر النسخ تلقائيًا؛ انسخ النص يدويًا من مربع الوصف.",
          "Could not copy automatically; copy the caption manually.",
        ),
      );
    }
  }

  async function downloadCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1200;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setMessage(t("تعذر إنشاء الصورة على هذا المتصفح.", "Could not create the image in this browser."));
      return;
    }

    ctx.fillStyle = "#F7F7FB";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#171441";
    ctx.fillRect(0, 0, canvas.width, 150);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 42px sans-serif";
    ctx.fillText("BASMA MOSTAQBAL", 60, 92);

    try {
      if (!property.image) throw new Error("No property image");
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = property.image;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("image-load-failed"));
      });

      const ratio = Math.max(1080 / image.width, 570 / image.height);
      const width = image.width * ratio;
      const height = image.height * ratio;
      ctx.save();
      ctx.beginPath();
      ctx.rect(60, 190, 1080, 570);
      ctx.clip();
      ctx.drawImage(image, 60 + (1080 - width) / 2, 190 + (570 - height) / 2, width, height);
      ctx.restore();
    } catch {
      ctx.fillStyle = "#C9C6FF";
      ctx.fillRect(60, 190, 1080, 570);
      ctx.fillStyle = "#29245F";
      ctx.font = "bold 38px sans-serif";
      ctx.fillText(t("صورة العقار متاحة عبر الرابط", "Property image available via link"), 95, 480);
    }

    ctx.fillStyle = "#29245F";
    ctx.font = "bold 42px sans-serif";
    ctx.fillText(String(property.title ?? "").slice(0, 38), 60, 835);
    ctx.font = "28px sans-serif";
    ctx.fillStyle = "#55516F";
    ctx.fillText(
      `${property.location}  |  ${property.area ?? "-"} m²  |  ${property.bedrooms ?? "-"} ${t("غرف", "bedrooms")}`,
      60,
      895,
    );
    ctx.fillStyle = "#171441";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(
      `${new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US").format(Number(property.price ?? 0))} ${t("جنيه", "EGP")}`,
      60,
      970,
    );
    ctx.font = "24px sans-serif";
    ctx.fillStyle = "#29245F";
    ctx.fillText(window.location.host, 60, 1090);

    try {
      const link = document.createElement("a");
      link.download = `basma-property-${property.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setMessage(t("تم تجهيز بطاقة الصورة للتنزيل.", "Property image card downloaded."));
    } catch {
      setMessage(
        t(
          "تعذر تنزيل الصورة بسبب قيود مصدر الصورة. جرّب صورة مستضافة على نفس الموقع.",
          "The image could not be downloaded because of image-source restrictions. Try an image hosted on this site.",
        ),
      );
    }
  }

  const shareLinks = [
    {
      label: "Facebook",
      icon: Globe,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      label: "WhatsApp",
      icon: MessageCircle,
      href: `https://wa.me/?text=${encodeURIComponent(caption)}`,
    },
    {
      label: "Telegram",
      icon: Send,
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(caption)}`,
    },
  ];

  return (
    <section
      dir={direction}
      className="mt-8 rounded-2xl border border-[#E5E4F0] bg-white p-5 shadow-sm md:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C9C6FF]/30 text-[#29245F]">
          <Share2 size={22} />
        </span>
        <div>
          <h2 className="text-xl font-bold text-[#171441]">Basma Smart Share</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("جهّز وصف العقار وشاركه على منصاتك.", "Prepare a property caption and share it on your social channels.")}
          </p>
        </div>
      </div>

      <label className="mt-5 block text-sm font-semibold text-slate-700">
        {t("الوصف الجاهز للنشر", "Ready-to-post caption")}
      </label>
      <textarea
        readOnly
        value={caption}
        rows={5}
        className="mt-2 w-full rounded-xl border border-slate-200 bg-[#F7F7FB] p-3 text-sm leading-7 text-slate-700"
      />

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {shareLinks.map(({ label, icon: Icon, href }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-[#29245F] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#171441]"
          >
            <Icon size={18} />
            {label}
          </a>
        ))}

        <button
          type="button"
          onClick={() => void copyCaption()}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#29245F]/20 px-3 py-3 text-sm font-bold text-[#29245F] hover:bg-[#C9C6FF]/20"
        >
          <Copy size={18} />
          {t("نسخ النص", "Copy caption")}
        </button>

        <button
          type="button"
          onClick={() => void downloadCard()}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#29245F]/20 px-3 py-3 text-sm font-bold text-[#29245F] hover:bg-[#C9C6FF]/20"
        >
          <Download size={18} />
          {t("تنزيل صورة", "Download image")}
        </button>

        <a
          href="https://www.instagram.com/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-[#29245F]/20 px-3 py-3 text-sm font-bold text-[#29245F] hover:bg-[#C9C6FF]/20"
        >
          <Camera size={18} />
          Instagram
        </a>
      </div>

      {message && (
        <p role="status" className="mt-3 text-sm font-semibold text-[#29245F]">
          {message}
        </p>
      )}
      <p className="mt-4 text-xs leading-6 text-slate-500">
        {t(
          "ملاحظة: المشاركة السريعة تفتح المنصة وتجهّز الرابط أو النص. النشر المباشر يحتاج ربط حسابات الشركة عبر واجهات API الرسمية.",
          "Note: quick share opens the platform with a link or caption. Direct publishing requires connecting business accounts through official APIs.",
        )}
      </p>
    </section>
  );
}
