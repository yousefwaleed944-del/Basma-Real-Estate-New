
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpLeft,
  ArrowUpRight,
} from "lucide-react";
import { useI18n } from "../i18n/I18nContext";

type SubItem = { ar: string; en: string; query: string };

type PropertyMenuItem = {
  ar: string;
  en: string;
  type: string;
  children: SubItem[];
};

type ProjectMenuItem = {
  ar: string;
  en: string;
  category: string;
};

export default function Navbar() {
  const { language, direction, toggleLanguage, t } = useI18n();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobilePropertiesOpen, setMobilePropertiesOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState("");
  const [mobileProjectsOpen, setMobileProjectsOpen] = useState(false);

  const isArabic = language === "ar";
  const Arrow = isArabic ? ArrowUpLeft : ArrowUpRight;
  const SideArrow = direction === "rtl" ? ChevronLeft : ChevronRight;

  const propertyMenu: PropertyMenuItem[] = [
    {
      ar: "شقق",
      en: "Apartments",
      type: "apartment",
      children: [
        { ar: "للبيع كاش", en: "Cash sale", query: "purpose=sale&payment=cash" },
        { ar: "للبيع تقسيط", en: "Installment sale", query: "purpose=sale&payment=installments" },
        { ar: "للإيجار قانون جديد", en: "New-law rental", query: "purpose=rent&finishing=finished" },
        { ar: "للإيجار مفروش", en: "Furnished rental", query: "purpose=rent&finishing=furnished" },
      ],
    },
    {
      ar: "فيلات",
      en: "Villas",
      type: "villa",
      children: [
        { ar: "للبيع كاش", en: "Cash sale", query: "purpose=sale&payment=cash" },
        { ar: "للبيع تقسيط", en: "Installment sale", query: "purpose=sale&payment=installments" },
        { ar: "للإيجار", en: "For rent", query: "purpose=rent" },
      ],
    },
    {
      ar: "محلات تجارية",
      en: "Retail shops",
      type: "commercial",
      children: [
        { ar: "للبيع", en: "For sale", query: "purpose=sale" },
        { ar: "للإيجار", en: "For rent", query: "purpose=rent" },
      ],
    },
    {
      ar: "عيادات طبية",
      en: "Medical clinics",
      type: "clinic",
      children: [
        { ar: "للبيع", en: "For sale", query: "purpose=sale" },
        { ar: "للإيجار", en: "For rent", query: "purpose=rent" },
      ],
    },
    {
      ar: "مكاتب إدارية",
      en: "Administrative offices",
      type: "office",
      children: [
        { ar: "للبيع", en: "For sale", query: "purpose=sale" },
        { ar: "للإيجار", en: "For rent", query: "purpose=rent" },
      ],
    },
  ];

  const projectMenu: ProjectMenuItem[] = [
    { ar: "سكني", en: "Residential", category: "residential" },
    { ar: "تجاري", en: "Commercial", category: "commercial" },
    { ar: "إداري", en: "Administrative", category: "administrative" },
  ];

  const navItems = [
    { label: t("الرئيسية", "Home"), path: "/" },
    { label: t("من نحن", "About Us"), path: "/about" },
    { label: t("الأخبار", "News"), path: "/news" },
    { label: t("تواصل معنا", "Contact Us"), path: "/contact" },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap py-3 text-sm font-semibold transition-colors after:absolute after:bottom-0 after:start-0 after:h-0.5 after:bg-[#29245F] after:transition-all after:duration-300 ${
      isActive
        ? "text-[#29245F] after:w-full"
        : "text-[#45416F] after:w-0 hover:text-[#171441] hover:after:w-full"
    }`;

  const closeMenu = () => {
    setMenuOpen(false);
    setMobilePropertiesOpen(false);
    setMobileSubmenu("");
    setMobileProjectsOpen(false);
  };

  const propertyUrl = (type: string, query: string) =>
    `/properties?type=${type}${query ? `&${query}` : ""}`;

  const projectUrl = (category: string) =>
    `/projects?category=${category}`;

  return (
    <header
      dir={direction}
      className="sticky top-0 z-50 w-full border-b border-[#E4E1F2] bg-white shadow-[0_8px_30px_rgba(23,20,65,0.07)]"
    >
      <nav
        className="mx-auto flex min-h-[82px] max-w-[1600px] items-center justify-between gap-4 px-5 py-3 lg:px-10"
        aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"}
      >
        <Link
          to="/"
          onClick={closeMenu}
          aria-label="Basma Mostaqbal"
          className="flex shrink-0 items-center"
        >
          <img
            src="/basma-mostaqbal-logo.png"
            alt={isArabic ? "بصمة مستقبل" : "Basma Mostaqbal"}
            className="h-[62px] w-auto max-w-[175px] object-contain"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-6 xl:flex">
          {/* Home */}
          <NavLink to="/" end className={linkClass}>
            {t("الرئيسية", "Home")}
          </NavLink>

          {/* Projects Dropdown */}
          <div className="group relative">
            <Link
              to="/projects"
              className={`${linkClass({ isActive: false })} inline-flex items-center gap-1.5`}
            >
              {t("المشروعات", "Projects")}
              <ChevronDown
                size={15}
                className="transition-transform group-hover:rotate-180"
              />
            </Link>

            <div className="invisible absolute top-full start-0 z-[70] w-[220px] translate-y-2 border border-[#E4E1F2] bg-white opacity-0 shadow-[0_18px_45px_rgba(23,20,65,0.16)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              {projectMenu.map((item) => (
                <Link
                  key={item.category}
                  to={projectUrl(item.category)}
                  className="flex min-h-[54px] items-center justify-between border-b border-[#ECEAF4] px-5 text-sm font-semibold text-[#24204F] transition hover:bg-[#29245F] hover:text-white focus:bg-[#29245F] focus:text-white last:border-0"
                >
                  <span>{t(item.ar, item.en)}</span>
                  <SideArrow size={16} />
                </Link>
              ))}
            </div>
          </div>

          {/* Properties Dropdown */}
          <div className="group relative">
            <Link
              to="/properties"
              className={`${linkClass({ isActive: false })} inline-flex items-center gap-1.5`}
            >
              {t("العقارات", "Properties")}
              <ChevronDown
                size={15}
                className="transition-transform group-hover:rotate-180"
              />
            </Link>

            <div className="invisible absolute top-full start-0 z-[70] w-[260px] translate-y-2 border border-[#E4E1F2] bg-white opacity-0 shadow-[0_18px_45px_rgba(23,20,65,0.16)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              {propertyMenu.map((item) => (
                <div
                  key={item.type}
                  className="group/sub relative border-b border-[#ECEAF4] last:border-0"
                >
                  <Link
                    to={propertyUrl(item.type, "")}
                    className="flex min-h-[54px] items-center justify-between px-5 text-sm font-semibold text-[#24204F] transition hover:bg-[#29245F] hover:text-white focus:bg-[#29245F] focus:text-white"
                  >
                    <span>{t(item.ar, item.en)}</span>
                    <SideArrow size={16} />
                  </Link>

                  <div
                    className={`invisible absolute top-0 z-[71] w-[245px] border border-[#E4E1F2] bg-white opacity-0 shadow-[0_18px_45px_rgba(23,20,65,0.16)] transition-all duration-150 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100 ${
                      direction === "rtl" ? "right-full" : "left-full"
                    }`}
                  >
                    {item.children.map((child, index) => (
                      <Link
                        key={`${item.type}-${index}`}
                        to={propertyUrl(item.type, child.query)}
                        className="flex min-h-[52px] items-center px-5 text-sm text-[#24204F] transition hover:bg-[#29245F] hover:text-white focus:bg-[#29245F] focus:text-white"
                      >
                        {t(child.ar, child.en)}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Remaining Links */}
          {navItems.slice(1).map((item) => (
            <NavLink key={item.path} to={item.path} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#29245F] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#171441] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B86D9]"
          >
            <span>{isArabic ? "احجز استشارة" : "Book a Consultation"}</span>
            <Arrow size={17} />
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-12 min-w-[54px] rounded-lg border border-[#D8D4EA] bg-white px-3 text-sm font-bold text-[#29245F] transition hover:bg-[#F0EFF8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B86D9]"
            aria-label={isArabic ? "Switch to English" : "التبديل للعربية"}
          >
            {isArabic ? "EN" : "عربي"}
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-11 min-w-[50px] rounded-lg border border-[#D8D4EA] bg-white px-3 text-sm font-bold text-[#29245F] hover:bg-slate-100"
            aria-label={isArabic ? "Switch to English" : "التبديل للعربية"}
          >
            {isArabic ? "EN" : "عربي"}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D8D4EA] bg-white text-[#29245F] hover:bg-slate-100"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="basma-mobile-navigation"
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div
          id="basma-mobile-navigation"
          dir={direction}
          className="border-t border-slate-200 bg-white px-5 pb-5 pt-3 shadow-lg xl:hidden"
        >
          <div className="mx-auto flex max-w-[1600px] flex-col">
            <NavLink
              to="/"
              end
              onClick={closeMenu}
              className="border-b border-[#ECEAF4] px-3 py-4 text-sm font-semibold text-[#24204F]"
            >
              {t("الرئيسية", "Home")}
            </NavLink>

            {/* Mobile Projects */}
            <div className="border-b border-[#ECEAF4]">
              <div className="flex items-center">
                <Link
                  to="/projects"
                  onClick={closeMenu}
                  className="flex-1 px-3 py-4 text-sm font-semibold text-slate-700"
                >
                  {t("المشروعات", "Projects")}
                </Link>

                <button
                  type="button"
                  onClick={() => setMobileProjectsOpen((v) => !v)}
                  aria-label={t("فتح تصنيفات المشروعات", "Expand project categories")}
                  aria-expanded={mobileProjectsOpen}
                  className="p-4 text-[#29245F]"
                >
                  <ChevronDown
                    size={18}
                    className={mobileProjectsOpen ? "rotate-180" : ""}
                  />
                </button>
              </div>

              {mobileProjectsOpen && (
                <div className="pb-2">
                  {projectMenu.map((item) => (
                    <Link
                      key={item.category}
                      to={projectUrl(item.category)}
                      onClick={closeMenu}
                      className="block border-t border-[#ECEAF4] bg-[#F7F7FB] px-9 py-3 text-sm font-medium text-[#45416F]"
                    >
                      {t(item.ar, item.en)}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile Properties */}
            <div className="border-b border-[#ECEAF4]">
              <div className="flex items-center">
                <Link
                  to="/properties"
                  onClick={closeMenu}
                  className="flex-1 px-3 py-4 text-sm font-semibold text-slate-700"
                >
                  {t("العقارات", "Properties")}
                </Link>

                <button
                  type="button"
                  aria-label={t("فتح أنواع العقارات", "Expand property types")}
                  aria-expanded={mobilePropertiesOpen}
                  onClick={() => setMobilePropertiesOpen((v) => !v)}
                  className="p-4 text-[#29245F]"
                >
                  <ChevronDown
                    size={18}
                    className={mobilePropertiesOpen ? "rotate-180" : ""}
                  />
                </button>
              </div>

              {mobilePropertiesOpen && (
                <div className="pb-2">
                  {propertyMenu.map((item) => (
                    <div key={item.type} className="border-t border-[#ECEAF4]">
                      <div className="flex items-center">
                        <Link
                          to={propertyUrl(item.type, "")}
                          onClick={closeMenu}
                          className="flex-1 px-5 py-3 text-sm text-slate-700"
                        >
                          {t(item.ar, item.en)}
                        </Link>

                        <button
                          type="button"
                          aria-label={t("فتح التصنيفات الفرعية", "Expand subcategories")}
                          aria-expanded={mobileSubmenu === item.type}
                          onClick={() =>
                            setMobileSubmenu((v) =>
                              v === item.type ? "" : item.type
                            )
                          }
                          className="p-3 text-[#29245F]"
                        >
                          <ChevronDown
                            size={16}
                            className={
                              mobileSubmenu === item.type ? "rotate-180" : ""
                            }
                          />
                        </button>
                      </div>

                      {mobileSubmenu === item.type &&
                        item.children.map((child, index) => (
                          <Link
                            key={`${item.type}-${index}`}
                            to={propertyUrl(item.type, child.query)}
                            onClick={closeMenu}
                            className="block bg-slate-50 px-9 py-3 text-sm text-slate-600"
                          >
                            {t(child.ar, child.en)}
                          </Link>
                        ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {navItems.slice(1).map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenu}
                className="border-b border-[#ECEAF4] px-3 py-4 text-sm font-semibold text-[#24204F]"
              >
                {item.label}
              </NavLink>
            ))}

            <Link
              to="/contact"
              onClick={closeMenu}
              className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#29245F] px-5 text-sm font-bold text-white"
            >
              {t("احجز استشارة", "Book a Consultation")}
              <Arrow size={17} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
