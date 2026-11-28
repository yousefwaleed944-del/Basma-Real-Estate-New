
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import { getTrackingSessionId, trackLeadSuccess } from "../lib/tracking";

const COMPANY_LAT = 30.078274;
const COMPANY_LNG = 31.666212;

const COMPANY_PHONE = "+201111959090";

const MAP_URL = `https://www.google.com/maps?q=${COMPANY_LAT},${COMPANY_LNG}&z=16&output=embed`;

const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${COMPANY_LAT},${COMPANY_LNG}`;

const WHATSAPP_URL =
  `https://wa.me/201111959090?text=${encodeURIComponent(
    "مرحبًا، أريد الاستفسار عن العقارات المتاحة لدى بصمة مستقبل."
  )}`;

const contactOptions = [
  {
    icon: "☎",
    ar: "اتصال مباشر",
    en: "Call our team",
    detailAr: "01111959090",
    detailEn: "01111959090",
    href: `tel:${COMPANY_PHONE}`,
    actionAr: "اتصل الآن",
    actionEn: "Call now",
    external: false,
  },
  {
    icon: "◉",
    ar: "واتساب",
    en: "WhatsApp",
    detailAr: "01111959090",
    detailEn: "01111959090",
    href: WHATSAPP_URL,
    actionAr: "ابدأ المحادثة",
    actionEn: "Start a conversation",
    external: true,
  },
  {
    icon: "⌖",
    ar: "زيارة المكتب",
    en: "Visit our office",
    detailAr: "يمكنك الوصول إلينا عبر الخريطة",
    detailEn: "Find our office using the map",
    href: "#company-location",
    actionAr: "اعرف موقعنا",
    actionEn: "View our location",
    external: false,
  },
];

export default function ContactPage() {
  const { t, direction } = useI18n();

  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [topic, setTopic] = useState("buy");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = Object.fromEntries(form.entries());
    const params = new URLSearchParams(window.location.search);

    const intent = ["buy", "rent", "invest"].includes(topic)
      ? topic
      : "buy";

    const topicLabel: Record<string, string> = {
      buy: "شراء عقار",
      rent: "استئجار عقار",
      sell: "بيع عقار",
      invest: "استثمار عقاري",
      other: "استفسار آخر",
    };

    const extraDetails = String(data.message || "").trim();

    const notes = [
      `نوع التواصل: ${topicLabel[topic] || topic}`,
      extraDetails,
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      name: String(data.name || "").trim(),
      phone: String(data.phone || "").trim(),
      email: String(data.email || "").trim() || null,
      intent,
      propertyType: "general",
      preferredArea: "غير محدد",
      payment: "flexible",
      notes: notes || null,
      source: params.get("utm_source")
        ? "campaign"
        : document.referrer
          ? "referral"
          : "website",
      campaign: params.get("utm_campaign") || null,
      utmSource: params.get("utm_source") || null,
      utmMedium: params.get("utm_medium") || null,
      utmCampaign: params.get("utm_campaign") || null,
      trackingSessionId: getTrackingSessionId(),
      landingPage: window.location.pathname,
      referrer: document.referrer || null,
    };

    setSubmitting(true);
    setSent(false);
    setSubmitError("");

    try {
      const apiBase = (
        import.meta.env.VITE_API_URL || "http://localhost:4000"
      ).replace(/\/$/, "");

      const response = await fetch(`${apiBase}/api/inquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ||
            t(
              "تعذر إرسال الطلب. حاول مرة أخرى.",
              "Could not submit your request. Please try again."
            )
        );
      }

      setSent(true);
      trackLeadSuccess({ form: "contact" });
      formElement.reset();
      setTopic("buy");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : t(
              "حدث خطأ أثناء إرسال الطلب.",
              "An error occurred while submitting your request."
            )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      dir={direction}
      className="min-h-screen bg-[#FFFFFF] text-[#071D49]"
    >
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-[#071D49] px-5 pb-16 pt-36 text-white sm:px-8 md:pb-24 md:pt-44 lg:px-12">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative mx-auto max-w-[1440px]">
            <p className="text-[10px] font-semibold tracking-[0.3em] text-[#A6A9AE]">
              {t("نحن هنا لمساعدتك", "HERE WHEN YOU NEED US")}
            </p>

            <h1 className="mt-5 max-w-4xl text-4xl font-medium leading-tight sm:text-5xl md:text-6xl">
              {t(
                "خلّي خطوتك العقارية أسهل.",
                "Make your next property move easier."
              )}
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-8 text-white/70 sm:text-base">
              {t(
                "قول لنا بتدور على إيه، وهنساعدك ترتب اختياراتك وتوصل للخطوة المناسبة من غير تعقيد.",
                "Tell us what you need and our team will help you narrow down your options and decide on the right next step."
              )}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#contact-form"
                className="inline-flex min-h-12 items-center justify-center bg-[#A6A9AE] px-6 text-sm font-semibold text-[#071D49] transition hover:bg-[#E8D09E]"
              >
                {t("اطلب تواصلًا", "Request a call")}
              </a>

              <Link
                to="/properties"
                className="inline-flex min-h-12 items-center justify-center border border-white/35 px-6 text-sm text-white transition hover:border-[#A6A9AE] hover:text-[#A6A9AE]"
              >
                {t("تصفح العقارات", "Browse properties")}
              </Link>
            </div>
          </div>
        </section>

        {/* Contact Options */}
        <section className="mx-auto grid max-w-[1440px] gap-4 px-5 py-8 sm:grid-cols-3 sm:px-8 md:py-12 lg:px-12">
          {contactOptions.map((item) => (
            <a
              key={item.en}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="group flex gap-4 border border-[#E1E5EA] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#C6A15B] hover:shadow-lg hover:shadow-[#071D49]/5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#E8D7B1] text-xl text-[#071D49]">
                {item.icon}
              </span>

              <span>
                <span className="block text-base font-semibold">
                  {t(item.ar, item.en)}
                </span>

                <span className="mt-1 block text-xs leading-6 text-slate-500">
                  {t(item.detailAr, item.detailEn)}
                </span>

                <span className="mt-3 block text-xs font-semibold text-[#52657E]">
                  {t(item.actionAr, item.actionEn)} ↗
                </span>
              </span>
            </a>
          ))}
        </section>

        {/* Company Location */}
        <section
          id="company-location"
          className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8 md:pb-24 lg:px-12"
        >
          <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.25em] text-[#52657E]">
                {t("موقعنا", "OUR LOCATION")}
              </p>

              <h2 className="mt-3 text-3xl font-medium leading-snug sm:text-4xl">
                {t(
                  "يسعدنا زيارتك في مقرنا",
                  "We'd love to welcome you"
                )}
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-600">
                {t(
                  "يمكنك مشاهدة موقع الشركة على الخريطة والحصول على الاتجاهات للوصول إلينا بسهولة.",
                  "Find our office on the map and get directions to reach us easily."
                )}
              </p>
            </div>

            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 bg-[#071D49] px-6 text-sm font-semibold text-white transition hover:bg-[#123A68]"
            >
              {t("افتح الاتجاهات", "Get directions")} ↗
            </a>
          </div>

          <div className="overflow-hidden border border-[#E1E5EA] bg-white shadow-sm">
            <iframe
              title={t(
                "موقع شركة بصمة مستقبل على الخريطة",
                "Basma Mostaqbal company location"
              )}
              src={MAP_URL}
              width="100%"
              height="430"
              style={{ border: 0, display: "block" }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />

            <div className="flex flex-col gap-3 border-t border-[#E1E5EA] bg-[#F7F8FA] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#071D49]">
                  {t(
                    "مقر بصمة مستقبل",
                    "Basma Mostaqbal Office"
                  )}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {COMPANY_LAT}, {COMPANY_LNG}
                </p>
              </div>

              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-[#52657E] hover:underline"
              >
                {t("عرض على Google Maps", "View on Google Maps")} ↗
              </a>
            </div>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className="mx-auto grid max-w-[1440px] gap-10 px-5 pb-16 sm:px-8 md:pb-24 lg:grid-cols-[0.75fr_1.25fr] lg:px-12">
          <aside className="pt-2">
            <p className="text-[10px] font-bold tracking-[0.25em] text-[#071D49]">
              {t("تواصل واضح من البداية", "A CLEAR START")}
            </p>

            <h2 className="mt-4 text-3xl font-medium leading-snug sm:text-4xl">
              {t(
                "مش لازم تكون عارف كل التفاصيل.",
                "You don't need to have every detail figured out."
              )}
            </h2>

            <p className="mt-4 text-sm leading-8 text-slate-600">
              {t(
                "حدد احتياجك الأساسي وسيقوم فريقنا بمساعدتك في الخطوات التالية. كلما شاركتنا معلومات أدق عن الميزانية والمنطقة ونوع العقار، كان ترشيح الخيارات المناسبة أسهل.",
                "Start with your main need and we'll help with the next steps. Sharing your budget, preferred area and property type helps us recommend more relevant options."
              )}
            </p>

            <div className="mt-8 space-y-4 border-t border-[#E4DED2] pt-6">
              <div className="flex gap-3">
                <span className="text-[#071D49]">01</span>
                <p className="text-sm leading-7 text-slate-600">
                  {t(
                    "املأ البيانات الأساسية في أقل من دقيقة.",
                    "Share the essentials in under a minute."
                  )}
                </p>
              </div>

              <div className="flex gap-3">
                <span className="text-[#071D49]">02</span>
                <p className="text-sm leading-7 text-slate-600">
                  {t(
                    "حدد طريقة التواصل المناسبة لك.",
                    "Choose the contact method that suits you."
                  )}
                </p>
              </div>

              <div className="flex gap-3">
                <span className="text-[#071D49]">03</span>
                <p className="text-sm leading-7 text-slate-600">
                  {t(
                    "ناقش الخيارات والمعاينة مع الفريق.",
                    "Discuss suitable options and viewings with the team."
                  )}
                </p>
              </div>
            </div>

            <div className="mt-8 border border-[#E1E5EA] bg-[#F1EEE7] p-5">
              <p className="text-sm font-semibold">
                {t(
                  "بتدور على عقار بمواصفات محددة؟",
                  "Looking for something specific?"
                )}
              </p>

              <p className="mt-2 text-xs leading-6 text-slate-600">
                {t(
                  "استخدم نموذج طلب العقار لتحديد النوع والمنطقة والميزانية والمساحة.",
                  "Use the property request form to specify type, area, budget and size."
                )}
              </p>

              <Link
                to="/request-property"
                className="mt-4 inline-flex text-sm font-semibold text-[#52657E] hover:underline"
              >
                {t("حدد مواصفات عقارك", "Tell us your requirements")} ↗
              </Link>
            </div>
          </aside>

          {/* Contact Form */}
          <form
            id="contact-form"
            onSubmit={handleSubmit}
            className="border border-[#E1E5EA] bg-white p-5 sm:p-8 md:p-10"
          >
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.25em] text-[#071D49]">
                  {t("نموذج التواصل", "CONTACT FORM")}
                </p>

                <h2 className="mt-2 text-2xl font-medium">
                  {t("خلينا نساعدك", "Let's help you")}
                </h2>
              </div>

              <span className="border border-[#E1E5EA] px-3 py-2 text-[11px] text-slate-500">
                {t("خطوة بسيطة", "A simple first step")}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-600">
                {t("الاسم الكامل", "Full name")} *
                <input
                  required
                  name="name"
                  autoComplete="name"
                  className="mt-2 min-h-12 w-full border border-[#DCE1E7] bg-[#F7F8FA] px-3 text-sm text-[#071D49] outline-none transition placeholder:text-slate-400 focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/20"
                  placeholder={t("اكتب اسمك", "Your full name")}
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                {t("رقم الهاتف", "Phone number")} *
                <input
                  required
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  pattern="[0-9+()\-\s]{8,20}"
                  className="mt-2 min-h-12 w-full border border-[#DCE1E7] bg-[#F7F8FA] px-3 text-sm text-[#071D49] outline-none transition placeholder:text-slate-400 focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/20"
                  placeholder="+20 1X XXXX XXXX"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                {t("البريد الإلكتروني", "Email address")}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  className="mt-2 min-h-12 w-full border border-[#DCE1E7] bg-[#F7F8FA] px-3 text-sm text-[#071D49] outline-none transition placeholder:text-slate-400 focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/20"
                  placeholder="name@example.com"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                {t("سبب التواصل", "What can we help with?")}
                <select
                  name="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-2 min-h-12 w-full border border-[#DCE1E7] bg-[#F7F8FA] px-3 text-sm text-[#071D49] outline-none focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/20"
                >
                  <option value="buy">
                    {t("شراء عقار", "Buying a property")}
                  </option>
                  <option value="rent">
                    {t("استئجار عقار", "Renting a property")}
                  </option>
                  <option value="sell">
                    {t("بيع عقار", "Selling a property")}
                  </option>
                  <option value="invest">
                    {t("استثمار عقاري", "Property investment")}
                  </option>
                  <option value="other">
                    {t("استفسار آخر", "Something else")}
                  </option>
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                {t(
                  "تفاصيل إضافية (اختياري)",
                  "Anything else? (optional)"
                )}
                <textarea
                  name="message"
                  rows={4}
                  className="mt-2 w-full resize-y border border-[#DCE1E7] bg-[#F7F8FA] px-3 py-3 text-sm text-[#071D49] outline-none transition placeholder:text-slate-400 focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/20"
                  placeholder={t(
                    "اكتب المنطقة أو الميزانية أو أي تفاصيل تساعدنا...",
                    "Share your preferred area, budget or any helpful details..."
                  )}
                />
              </label>
            </div>

            <p className="mt-4 text-[11px] leading-6 text-slate-500">
              {t(
                "لن نستخدم بياناتك إلا للتواصل بشأن طلبك. سيتم إرسال البيانات إلى نظام الموقع لتسجيل طلبك ومتابعته.",
                "Your details will only be used to respond to your request. Your submission will be sent to the website system for recording and follow-up."
              )}
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex min-h-12 w-full items-center justify-center bg-[#071D49] px-6 text-sm font-semibold text-white transition hover:bg-[#123A68] disabled:cursor-wait disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A6A9AE]"
            >
              {submitting
                ? t("جارٍ إرسال الطلب...", "Submitting...")
                : t("إرسال طلب التواصل", "Send contact request")}
              <span className="mx-2">↗</span>
            </button>

            {submitError && (
              <p
                role="alert"
                className="mt-3 border border-red-200 bg-red-50 p-3 text-xs leading-6 text-red-700"
              >
                {submitError}
              </p>
            )}

            {sent && (
              <p
                role="status"
                className="mt-3 border border-[#D9E8D9] bg-[#F3FAF2] p-3 text-xs leading-6 text-[#285B34]"
              >
                {t(
                  "تم استلام طلبك بنجاح! سيتواصل معك فريقنا قريبًا.",
                  "Your request was received successfully. Our team will contact you soon."
                )}
              </p>
            )}
          </form>
        </section>
      </main>

      <Footer />
    </div>
  );
}
