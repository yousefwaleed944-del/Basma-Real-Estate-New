import { MessageCircle, Send, Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../i18n/I18nContext";

type Props = {
  name: string;
  location: string;
  description: string;
  image: string;
  projectId: string;
};

export default function ProjectShareActions({
  name,
  location,
  description,
  image,
  projectId,
}: Props) {
  const { t, direction } = useI18n();
  const [copied, setCopied] = useState(false);

  const url = `${window.location.origin}/projects#${encodeURIComponent(projectId)}`;
  const caption = `${name}\n${location}\n${description}\n${url}`;

  const links = [
    {
      label: "Facebook",
      icon: Share2,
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
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`${name} — ${location}`)}`,
    },
  ];

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div dir={direction} className="mt-4 flex flex-wrap gap-2">
      {links.map(({ label, icon: Icon, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-[#29245F]/15 px-3 py-2 text-xs font-bold text-[#29245F] transition hover:bg-[#C9C6FF]/20"
        >
          <Icon size={15} aria-hidden="true" />
          {label}
        </a>
      ))}

      <button
        type="button"
        onClick={copyDetails}
        className="inline-flex items-center gap-2 rounded-lg border border-[#29245F]/15 px-3 py-2 text-xs font-bold text-[#29245F] transition hover:bg-[#C9C6FF]/20"
      >
        <Copy size={15} aria-hidden="true" />
        {copied ? t("تم النسخ", "Copied") : t("نسخ التفاصيل", "Copy details")}
      </button>

      {image ? (
        <a className="sr-only" href={image} target="_blank" rel="noreferrer">
          {t("صورة المشروع", "Project image")}
        </a>
      ) : null}
    </div>
  );
}
