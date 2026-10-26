import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";

export default function Footer() {
  const { t, direction } = useI18n();
  const links = [
    { to: "/properties", ar: "العقارات", en: "Properties" },
    { to: "/projects", ar: "المشروعات", en: "Developments" },
    { to: "/about", ar: "من نحن", en: "About" },
    { to: "/news", ar: "المجلة العقارية", en: "Journal" },
    { to: "/contact", ar: "تواصل معنا", en: "Contact" },
  ];

  return (
    <footer dir={direction} className="bg-[#171441] px-5 pb-6 pt-14 text-white sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-[1440px] gap-10 border-b border-white/15 pb-10 md:grid-cols-[1.3fr_0.7fr_0.7fr]">
        <div>
          <Link to="/" className="inline-flex items-center">
            <img src="/basma-mostaqbal-logo.png" alt={t("بصمة مستقبل", "Basma Mostaqbal")} className="h-[76px] w-auto max-w-[230px] object-contain" />
          </Link>
          <p className="mt-5 max-w-md text-sm leading-8 text-white/60">
            {t("تجربة عقارية أكثر وضوحًا، واختيارات مدروسة تناسب احتياجاتك وتطلعاتك.", "A clearer property journey, with considered choices shaped around your needs and ambitions.")}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[#29245F]">{t("روابط سريعة", "QUICK LINKS")}</p>
          <div className="mt-5 grid gap-3">
            {links.map((link) => <Link key={link.to} to={link.to} className="w-fit text-sm text-white/65 transition hover:text-[#C9C6FF]">{t(link.ar, link.en)}</Link>)}
          </div>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[#29245F]">{t("تواصل معنا", "GET IN TOUCH")}</p>
          <p className="mt-5 text-sm leading-7 text-white/65">{t("يسعدنا مساعدتك في استكشاف الخيارات العقارية المناسبة.", "We would be glad to help you explore suitable property options.")}</p>
          <Link to="/contact" className="mt-5 inline-flex items-center gap-3 border-b border-[#29245F] pb-2 text-xs text-[#C9C6FF]">{t("احجز استشارة", "Request a consultation")} ↗</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 pt-5 text-[10px] text-white/40 sm:flex-row">
        <p>© {new Date().getFullYear()} BASMA MOSTAQBAL. {t("جميع الحقوق محفوظة.", "All rights reserved.")}</p>
        <p>{t("بصمة مستقبل للتسويق والتطوير العقاري", "Real Estate Marketing & Development")}</p>
      </div>
    </footer>
  );
}
