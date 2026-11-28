
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";
import brandLogo from "../assets/future-imprint-logo-transparent.png";

import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
  FaTiktok,
} from "react-icons/fa6";

export default function Footer() {
  const { t, direction } = useI18n();

  const links = [
    { to: "/properties", ar: "العقارات", en: "Properties" },
    { to: "/projects", ar: "المشروعات", en: "Developments" },
    { to: "/about", ar: "من نحن", en: "About" },
    { to: "/news", ar: "المجلة العقارية", en: "Journal" },
    { to: "/contact", ar: "تواصل معنا", en: "Contact" },
  ];

  const socialLinks = [
    {
      name: "Facebook",
      href: "https://www.facebook.com/share/1FGoCMDr6K/?mibextid=wwXIfr",
      Icon: FaFacebookF,
      hover: "hover:bg-[#1877F2]",
    },
    {
      name: "Instagram",
      href: "https://www.instagram.com/future_imprint_fcc/",
      Icon: FaInstagram,
      hover: "hover:bg-[#E1306C]",
    },
    {
      name: "X",
      href: "https://x.com/futureImprintFI",
      Icon: FaXTwitter,
      hover: "hover:bg-black",
    },
    {
      name: "TikTok",
      href: "https://www.tiktok.com/@future_imprint",
      Icon: FaTiktok,
      hover: "hover:bg-[#111111]",
    },
  ];

  return (
    <footer
      dir={direction}
      className="relative overflow-hidden bg-[#061A3D] px-5 pb-6 pt-14 text-white sm:px-8 lg:px-12"
    >
      {/* Subtle background decoration */}
      <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full border border-white/[0.04]" />
      <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/[0.04]" />

      <div className="relative mx-auto grid max-w-[1440px] gap-12 border-b border-white/10 pb-10 md:grid-cols-[1.3fr_0.7fr_0.7fr]">

        {/* Brand Section */}
        <div>
          <Link
            to="/"
            aria-label={t(
              "الصفحة الرئيسية - بصمة المستقبل",
              "Home - Future Imprint Real Estate"
            )}
            className="inline-flex items-center"
          >
            <img
              src={brandLogo}
              alt={t(
                "بصمة المستقبل للتسويق العقاري",
                "Future Imprint Real Estate"
              )}
              className="block h-auto w-[190px] max-w-full object-contain opacity-90 transition-opacity duration-300 hover:opacity-100 sm:w-[215px]"
              style={{ filter: "brightness(0) invert(1)" }}
            />
          </Link>

          <p className="mt-5 max-w-md text-sm leading-8 text-white/55">
            {t(
              "تجربة عقارية أكثر وضوحًا، واختيارات مدروسة تناسب احتياجاتك وتطلعاتك.",
              "A clearer property journey, with considered choices shaped around your needs and ambitions."
            )}
          </p>

          {/* Social Media */}
          <div className="mt-7">
            <p className="mb-4 text-xs font-semibold tracking-wider text-white/55">
              {t("تابعنا على", "FOLLOW US")}
            </p>

            <div className="flex items-center gap-3">
              {socialLinks.map(({ name, href, Icon, hover }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  title={name}
                  className={`
                    group flex h-11 w-11 items-center justify-center
                    rounded-full border border-white/15
                    bg-white/[0.04] text-white/75
                    transition-all duration-300
                    hover:-translate-y-1 hover:border-transparent
                    hover:text-white hover:shadow-lg ${hover}
                  `}
                >
                  <Icon
                    size={18}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-white/45">
            {t("روابط سريعة", "QUICK LINKS")}
          </p>

          <div className="mt-5 grid gap-4">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="w-fit text-sm text-white/65 transition-colors duration-200 hover:text-white"
              >
                {t(link.ar, link.en)}
              </Link>
            ))}
          </div>
        </div>

        {/* Contact Section */}
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-white/45">
            {t("تواصل معنا", "GET IN TOUCH")}
          </p>

          <p className="mt-5 text-sm leading-7 text-white/60">
            {t(
              "يسعدنا مساعدتك في استكشاف الخيارات العقارية المناسبة.",
              "We would be glad to help you explore suitable property options."
            )}
          </p>

          <a
            href="tel:01111959090"
            dir="ltr"
            className="mt-4 block w-fit text-lg font-bold tracking-wide text-white transition hover:text-[#A6C8EA]"
          >
            01111959090
          </a>

          <Link
            to="/contact"
            className="mt-5 inline-flex items-center gap-3 border-b border-white/35 pb-2 text-xs text-white/70 transition hover:border-white hover:text-white"
          >
            {t("احجز استشارة", "Request a consultation")} ↗
          </Link>
        </div>
      </div>

      {/* Copyright */}
      <div className="relative mx-auto flex max-w-[1440px] flex-col justify-between gap-3 pt-6 text-[10px] text-white/40 sm:flex-row">
        <p>
          © {new Date().getFullYear()} BASMA MOSTAQBAL.{" "}
          {t("جميع الحقوق محفوظة.", "All rights reserved.")}
        </p>

        <p>
          {t(
            "بصمة مستقبل للتسويق والتطوير العقاري",
            "Real Estate Marketing & Development"
          )}
        </p>
      </div>
    </footer>
  );
}
