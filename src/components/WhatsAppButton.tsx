
import { FaWhatsapp } from "react-icons/fa6";
import { trackContact } from "../lib/tracking";

export default function WhatsAppButton() {
  const phoneNumber = "201111959090";

  const message = encodeURIComponent(
    "مرحباً، أريد الاستفسار عن خدمات بصمة مستقبل العقارية."
  );

  return (
    <a
      href={`https://wa.me/${phoneNumber}?text=${message}`}
      onClick={() => trackContact("whatsapp")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      title="تواصل معنا عبر واتساب"
      className="
        fixed bottom-6 right-6 z-[9999]
        flex h-14 w-14 items-center justify-center
        rounded-full bg-[#25D366]
        text-white shadow-xl
        transition-all duration-300
        hover:scale-110 hover:bg-[#20BA5A]
        hover:shadow-2xl
        active:scale-95
        sm:bottom-8 sm:right-8
      "
    >
      <FaWhatsapp size={31} />

      {/* Online indicator */}
      <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#25D366]" />
    </a>
  );
}
