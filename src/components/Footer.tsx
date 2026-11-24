
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";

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

  // Official Social Media Icons and Links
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
      hover: "hover:bg-[#111111] hover:text-[#25F4EE]",
    },
  ];

  return (
    <footer
      dir={direction}
      className="bg-[#101C32] px-5 pb-6 pt-14 text-white sm:px-8 lg:px-12"
    >
      <div className="mx-auto grid max-w-[1440px] gap-10 border-b border-white/15 pb-10 md:grid-cols-[1.3fr_0.7fr_0.7fr]">

        {/* Brand Section */}
        <div>
          <Link to="/" className="inline-flex items-center">
            <img
              src="/basma-mostaqbal-logo.png"
              alt={t("بصمة مستقبل", "Basma Mostaqbal")}
              className="h-[76px] w-auto max-w-[230px] object-contain"
            />
          </Link>

          <p className="mt-5 max-w-md text-sm leading-8 text-white/60">
            {t(
              "تجربة عقارية أكثر وضوحًا، واختيارات مدروسة تناسب احتياجاتك وتطلعاتك.",
              "A clearer property journey, with considered choices shaped around your needs and ambitions."
            )}
          </p>

          {/* Social Media */}
          <div className="mt-7">
            <p className="mb-4 text-xs font-semibold tracking-wider text-[#C9C6FF]">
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
                    rounded-xl border border-[#C9C6FF]/20
                    bg-[#29245F]/40 text-[#C9C6FF]
                    transition-all duration-300
                    hover:-translate-y-1 hover:scale-105
                    hover:border-transparent hover:text-white
                    hover:shadow-lg ${hover}
                  `}
                >
                  <Icon
                    size={19}
                    className="transition-transform duration-300 group-hover:scale-110"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[#C9C6FF]">
            {t("روابط سريعة", "QUICK LINKS")}
          </p>

          <div className="mt-5 grid gap-3">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="w-fit text-sm text-white/65 transition hover:text-[#C9C6FF]"
              >
                {t(link.ar, link.en)}
              </Link>
            ))}
          </div>
        </div>

        {/* Contact Section */}
        <div>
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[#C9C6FF]">
            {t("تواصل معنا", "GET IN TOUCH")}
          </p>

          <p className="mt-5 text-sm leading-7 text-white/65">
            {t(
              "يسعدنا مساعدتك في استكشاف الخيارات العقارية المناسبة.",
              "We would be glad to help you explore suitable property options."
            )}
          </p>

          <a
            href="tel:01111959090"
            dir="ltr"
            className="mt-4 block w-fit text-lg font-bold tracking-wide text-white transition hover:text-[#C9C6FF]"
          >
            01111959090
          </a>

          <Link
            to="/contact"
            className="mt-5 inline-flex items-center gap-3 border-b border-[#C9C6FF] pb-2 text-xs text-[#C9C6FF] transition hover:text-white"
          >
            {t("احجز استشارة", "Request a consultation")} ↗
          </Link>
        </div>
      </div>

      {/* Copyright */}
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 pt-5 text-[10px] text-white/40 sm:flex-row">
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
