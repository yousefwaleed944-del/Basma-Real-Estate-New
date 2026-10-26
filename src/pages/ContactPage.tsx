import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";

const contactOptions = [
  { icon: "☎", ar: "اتصال مباشر", en: "Call our team", detailAr: "أضف رقم الشركة الرسمي هنا", detailEn: "Add your official business number", href: "#contact-form", actionAr: "اطلب مكالمة", actionEn: "Request a call" },
  { icon: "◉", ar: "واتساب", en: "WhatsApp", detailAr: "تواصل سريع مع فريق المبيعات", detailEn: "A quick conversation with our team", href: "#contact-form", actionAr: "ابدأ المحادثة", actionEn: "Start a conversation" },
  { icon: "⌖", ar: "زيارة المكتب", en: "Visit our office", detailAr: "أضف عنوان الفرع ومواعيد العمل", detailEn: "Add your office address and opening hours", href: "#contact-form", actionAr: "احجز زيارة", actionEn: "Arrange a visit" },
];

export default function ContactPage() {
  const { t, direction } = useI18n();
  const [sent, setSent] = useState(false);
  const [topic, setTopic] = useState("buy");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const message = [
      t("طلب تواصل من موقع بصمة مستقبل", "Contact request from Basma Mostaqbal website"),
      `${t("الاسم", "Name")}: ${payload.name ?? ""}`,
      `${t("الهاتف", "Phone")}: ${payload.phone ?? ""}`,
      `${t("البريد", "Email")}: ${payload.email ?? "—"}`,
      `${t("نوع الطلب", "Request type")}: ${payload.topic ?? ""}`,
      `${t("التفاصيل", "Details")}: ${payload.message ?? "—"}`,
    ].join("\n");
    // Demo-friendly behavior: open the visitor's email app instead of pretending the form was saved.
    window.location.href = `mailto:CONTACT_EMAIL_HERE?subject=${encodeURIComponent(t("طلب تواصل جديد - بصمة مستقبل", "New contact request - Basma Mostaqbal"))}&body=${encodeURIComponent(message)}`;
    setSent(true);
  }

  return <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]">
    <Navbar />
    <main>
      <section className="relative overflow-hidden bg-[#171441] px-5 pb-16 pt-36 text-white sm:px-8 md:pb-24 md:pt-44 lg:px-12">
        <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border border-[#29245F]/20" />
        <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-[#29245F]/20" />
        <div className="relative mx-auto max-w-[1440px]">
          <p className="text-[10px] font-semibold tracking-[0.3em] text-[#C9C6FF]">{t("نحن هنا لمساعدتك", "HERE WHEN YOU NEED US")}</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-medium leading-tight sm:text-5xl md:text-6xl">{t("خلّي خطوتك العقارية أسهل.", "Make your next property move easier.")}</h1>
          <p className="mt-5 max-w-2xl text-sm leading-8 text-white/70 sm:text-base">{t("قول لنا بتدور على إيه، وهنساعدك ترتب اختياراتك وتوصل للخطوة المناسبة من غير تعقيد.", "Tell us what you need and our team will help you narrow down your options and decide on the right next step.")}</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href="#contact-form" className="inline-flex min-h-12 items-center justify-center bg-[#29245F] px-6 text-sm font-semibold text-[#171441] transition hover:bg-[#E8D09E]">{t("اطلب تواصلًا", "Request a call")}</a><Link to="/properties" className="inline-flex min-h-12 items-center justify-center border border-white/35 px-6 text-sm text-white transition hover:border-[#29245F] hover:text-[#C9C6FF]">{t("تصفح العقارات", "Browse properties")}</Link></div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-4 px-5 py-8 sm:grid-cols-3 sm:px-8 md:py-12 lg:px-12">
        {contactOptions.map((item) => <a key={item.en} href={item.href} className="group flex gap-4 border border-[#E7E1D6] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#C6A15B] hover:shadow-lg hover:shadow-[#171441]/5"><span className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#E8D7B1] text-xl text-[#29245F]">{item.icon}</span><span><span className="block text-base font-semibold">{t(item.ar, item.en)}</span><span className="mt-1 block text-xs leading-6 text-slate-500">{t(item.detailAr, item.detailEn)}</span><span className="mt-3 block text-xs font-semibold text-[#8D6C36]">{t(item.actionAr, item.actionEn)} ↗</span></span></a>)}
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-10 px-5 pb-16 sm:px-8 md:pb-24 lg:grid-cols-[0.75fr_1.25fr] lg:px-12">
        <aside className="pt-2"><p className="text-[10px] font-bold tracking-[0.25em] text-[#29245F]">{t("تواصل واضح من البداية", "A CLEAR START")}</p><h2 className="mt-4 text-3xl font-medium leading-snug sm:text-4xl">{t("مش لازم تكون عارف كل التفاصيل.", "You don't need to have every detail figured out.")}</h2><p className="mt-4 text-sm leading-8 text-slate-600">{t("حدد احتياجك الأساسي وسيقوم فريقنا بمساعدتك في الخطوات التالية. كلما شاركتنا معلومات أدق عن الميزانية والمنطقة ونوع العقار، كان ترشيح الخيارات المناسبة أسهل.", "Start with your main need and we'll help with the next steps. Sharing your budget, preferred area and property type helps us recommend more relevant options.")}</p>
          <div className="mt-8 space-y-4 border-t border-[#E4DED2] pt-6"><div className="flex gap-3"><span className="text-[#29245F]">01</span><p className="text-sm leading-7 text-slate-600">{t("املأ البيانات الأساسية في أقل من دقيقة.", "Share the essentials in under a minute.")}</p></div><div className="flex gap-3"><span className="text-[#29245F]">02</span><p className="text-sm leading-7 text-slate-600">{t("حدد طريقة التواصل المناسبة لك.", "Choose the contact method that suits you.")}</p></div><div className="flex gap-3"><span className="text-[#29245F]">03</span><p className="text-sm leading-7 text-slate-600">{t("ناقش الخيارات والمعاينة مع الفريق.", "Discuss suitable options and viewings with our team.")}</p></div></div>
          <div className="mt-8 border border-[#E7E1D6] bg-[#F1EEE7] p-5"><p className="text-sm font-semibold">{t("بتدور على عقار بمواصفات محددة؟", "Looking for something specific?")}</p><p className="mt-2 text-xs leading-6 text-slate-600">{t("استخدم نموذج طلب العقار لتحديد النوع والمنطقة والميزانية والمساحة.", "Use the property request form to specify type, area, budget and size.")}</p><Link to="/request-property" className="mt-4 inline-flex text-sm font-semibold text-[#8D6C36] hover:underline">{t("حدد مواصفات عقارك", "Tell us your requirements")} ↗</Link></div>
        </aside>

        <form id="contact-form" onSubmit={handleSubmit} className="border border-[#E7E1D6] bg-white p-5 sm:p-8 md:p-10">
          <div className="mb-7 flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[0.25em] text-[#29245F]">{t("نموذج التواصل", "CONTACT FORM")}</p><h2 className="mt-2 text-2xl font-medium">{t("خلينا نساعدك", "Let's help you")}</h2></div><span className="border border-[#E7E1D6] px-3 py-2 text-[11px] text-slate-500">{t("خطوة بسيطة", "A simple first step")}</span></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">{t("الاسم الكامل", "Full name")} *<input required name="name" autoComplete="name" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#171441] outline-none transition placeholder:text-slate-400 focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20" placeholder={t("اكتب اسمك", "Your full name")}/></label>
            <label className="text-xs font-medium text-slate-600">{t("رقم الهاتف", "Phone number")} *<input required name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+()\-\s]{8,20}" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#171441] outline-none transition placeholder:text-slate-400 focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20" placeholder="+20 1X XXXX XXXX"/></label>
            <label className="text-xs font-medium text-slate-600">{t("البريد الإلكتروني", "Email address")}<input name="email" type="email" autoComplete="email" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#171441] outline-none transition placeholder:text-slate-400 focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20" placeholder="name@example.com"/></label>
            <label className="text-xs font-medium text-slate-600">{t("سبب التواصل", "What can we help with?")}<select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#171441] outline-none focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20"><option value="buy">{t("شراء عقار", "Buying a property")}</option><option value="rent">{t("استئجار عقار", "Renting a property")}</option><option value="sell">{t("بيع عقار", "Selling a property")}</option><option value="invest">{t("استثمار عقاري", "Property investment")}</option><option value="other">{t("استفسار آخر", "Something else")}</option></select></label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">{t("تفاصيل إضافية (اختياري)", "Anything else? (optional)")}<textarea name="message" rows={4} className="mt-2 w-full resize-y border border-[#DCD6CA] bg-[#FCFBF8] px-3 py-3 text-sm text-[#171441] outline-none transition placeholder:text-slate-400 focus:border-[#29245F] focus:ring-2 focus:ring-[#29245F]/20" placeholder={t("اكتب المنطقة أو الميزانية أو أي تفاصيل تساعدنا...", "Share your preferred area, budget or any helpful details...")}/></label>
          </div>
          <p className="mt-4 text-[11px] leading-6 text-slate-500">{t("لن نستخدم بياناتك إلا للتواصل بشأن طلبك. قبل النشر النهائي، اربط النموذج بالبريد الرسمي أو قاعدة البيانات.", "Your details should only be used to respond to your request. Connect this form to your official email or database before launch.")}</p>
          <button type="submit" className="mt-6 flex min-h-12 w-full items-center justify-center bg-[#171441] px-6 text-sm font-semibold text-white transition hover:bg-[#29245F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#29245F]">{t("إرسال طلب التواصل", "Send contact request")} <span className="mx-2">↗</span></button>
          {sent && <p role="status" className="mt-3 border border-[#D9E8D9] bg-[#F3FAF2] p-3 text-xs leading-6 text-[#285B34]">{t("تم فتح تطبيق البريد لإرسال الطلب. لاستقبال الطلبات مباشرة من الموقع، يلزم إعداد البريد الرسمي أو ربط النموذج بالخادم.", "Your email app should open with the request prepared. To receive submissions directly, connect the form to your server or official email service.")}</p>}
        </form>
      </section>
    </main>
    <Footer />
  </div>;
}
