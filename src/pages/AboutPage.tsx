import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";

export default function AboutPage() {
  const { t, direction } = useI18n();
  const values = [
    { n: "01", ar: "الوضوح", en: "Clarity", arText: "معلومات واضحة تساعدك على فهم الخيارات قبل اتخاذ القرار.", enText: "Clear information to help you understand your options before deciding." },
    { n: "02", ar: "الاهتمام بالتفاصيل", en: "Attention to detail", arText: "ننظر إلى الموقع والمساحة وطبيعة الاستخدام كصورة متكاملة.", enText: "We consider location, space and intended use as a complete picture." },
    { n: "03", ar: "تجربة شخصية", en: "A personal experience", arText: "نبدأ بفهم احتياجاتك للوصول إلى خيارات أكثر ملاءمة.", enText: "We start by understanding your needs to identify more suitable options." },
  ];
  return <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#101C32]"><Navbar/><main>
    <section className="bg-[#101C32] px-5 pb-16 pt-36 text-white sm:px-8 md:pb-24 md:pt-44 lg:px-12"><div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-center"><div><p className="text-[10px] font-semibold tracking-[0.3em] text-[#C6A66B]">BASMA MOSTAQBAL</p><h1 className="mt-5 max-w-2xl text-4xl font-medium leading-[1.3] sm:text-5xl md:text-6xl">{t("عقارك ليس مجرد مساحة. إنه بداية.", "A property is more than space. It is a beginning.")}</h1><p className="mt-6 max-w-xl text-sm leading-8 text-white/65">{t("نؤمن أن الرحلة العقارية الجيدة تبدأ بالاستماع، والوضوح، وفهم ما يناسب أسلوب حياتك وخططك.", "We believe a better property journey begins with listening, clarity and understanding what fits your lifestyle and plans.")}</p><Link to="/contact" className="mt-8 inline-flex min-h-12 items-center gap-4 bg-[#101C32] px-6 text-xs font-semibold text-[#101C32]">{t("تحدث إلى فريقنا","Talk to our team")} ↗</Link></div><div className="relative min-h-[320px] overflow-hidden sm:min-h-[430px]"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85" alt={t("تصميم معماري معاصر","Contemporary architecture")} className="absolute inset-0 h-full w-full object-cover" loading="lazy"/><div className="absolute inset-0 bg-gradient-to-t from-[#101C32]/50 to-transparent"/></div></div></section>
    <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 md:py-24 lg:px-12"><p className="text-[10px] font-semibold tracking-[0.3em] text-[#101C32]">{t("ما نؤمن به","OUR APPROACH")}</p><h2 className="mt-4 text-3xl font-medium md:text-4xl">{t("تجربة أكثر وضوحًا، من البداية.", "A clearer experience, from the start.")}</h2><div className="mt-10 grid gap-4 md:grid-cols-3">{values.map(v=><article key={v.n} className="border-t border-[#101C32] bg-white p-6 sm:p-8"><p className="text-xs tracking-[0.2em] text-[#101C32]">{v.n}</p><h3 className="mt-6 text-xl font-medium">{t(v.ar,v.en)}</h3><p className="mt-3 text-sm leading-8 text-slate-600">{t(v.arText,v.enText)}</p></article>)}</div><p className="mt-8 text-xs leading-6 text-slate-500">{t("هذه الصفحة تصف نهجًا مقترحًا للعلامة التجارية؛ أضف بيانات الشركة الرسمية وخبراتها المعتمدة قبل النشر.", "This page describes a proposed brand approach; add verified company details and credentials before publishing.")}</p></section>
  </main><Footer/></div>;
}
