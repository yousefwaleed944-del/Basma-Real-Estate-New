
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
import brandLogo from "../assets/future-imprint-logo-transparent.png";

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
        { ar: "للإيجار قانون جديد", en: "New-law rental", query: "purpose=rent&rentalType=NEW_LAW" },
        { ar: "للإيجار مفروش", en: "Furnished rental", query: "purpose=rent&rentalType=FURNISHED" },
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
    `relative whitespace-nowrap py-3 text-sm font-semibold transition-colors after:absolute after:bottom-0 after:start-0 after:h-0.5 after:bg-[#1765A8] after:transition-all after:duration-200 ${
      isActive
        ? "text-[#071D49] after:w-full"
        : "text-[#344B70] after:w-0 hover:text-[#071D49] hover:after:w-full"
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
      className="sticky top-0 z-50 w-full border-b border-[#E5EAF0]/90 bg-white/95 shadow-[0_6px_28px_rgba(7,29,73,0.06)] backdrop-blur-xl"
    >
      <nav
        className="mx-auto flex min-h-[68px] max-w-[1600px] items-center justify-between gap-3 px-4 py-1 sm:px-5 lg:px-10 xl:px-12"
        aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"}
      >
        <Link
          to="/"
          onClick={closeMenu}
          aria-label="Basma Mostaqbal"
          className="flex shrink-0 items-center"
        >
          <img
            src={brandLogo}
            alt={isArabic ? "بصمة مستقبل" : "Basma Mostaqbal"}
            className="block h-auto w-[112px] max-w-[34vw] object-contain sm:w-[124px] xl:w-[136px] transition-transform duration-200 hover:scale-[1.01]"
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

            <div className="invisible absolute top-full start-0 z-[70] mt-3 w-[230px] translate-y-1 rounded-xl border border-[#E5EAF0] bg-white p-2 opacity-0 shadow-[0_20px_55px_rgba(7,29,73,0.14)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              {projectMenu.map((item) => (
                <Link
                  key={item.category}
                  to={projectUrl(item.category)}
                  className="flex min-h-[48px] items-center justify-between rounded-lg px-4 text-sm font-semibold text-[#071D49] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#1765A8] focus:bg-[#F1F5F9] focus:text-[#1765A8]"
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

            <div className="invisible absolute top-full start-0 z-[70] mt-3 w-[270px] translate-y-1 rounded-xl border border-[#E5EAF0] bg-white p-2 opacity-0 shadow-[0_20px_55px_rgba(7,29,73,0.14)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              {propertyMenu.map((item) => (
                <div
                  key={item.type}
                  className="group/sub relative border-b border-[#E5EAF0] last:border-0"
                >
                  <Link
                    to={propertyUrl(item.type, "")}
                    className="flex min-h-[48px] items-center justify-between rounded-lg px-4 text-sm font-semibold text-[#071D49] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#1765A8] focus:bg-[#F1F5F9] focus:text-[#1765A8]"
                  >
                    <span>{t(item.ar, item.en)}</span>
                    <SideArrow size={16} />
                  </Link>

                  <div
                    className={`invisible absolute top-0 z-[71] w-[245px] border border-[#DCE4ED] bg-white opacity-0 shadow-[0_18px_45px_rgba(23,20,65,0.16)] transition-all duration-150 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100 ${
                      direction === "rtl" ? "right-full" : "left-full"
                    }`}
                  >
                    {item.children.map((child, index) => (
                      <Link
                        key={`${item.type}-${index}`}
                        to={propertyUrl(item.type, child.query)}
                        className="flex min-h-[46px] items-center rounded-lg px-4 text-sm text-[#344B70] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#1765A8] focus:bg-[#F1F5F9] focus:text-[#1765A8]"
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
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#071D49] px-6 text-sm font-bold text-white shadow-[0_8px_20px_rgba(7,29,73,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#123A68] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1765A8]"
          >
            <span>{isArabic ? "احجز استشارة" : "Book a Consultation"}</span>
            <Arrow size={17} />
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-12 min-w-[54px] rounded-full border border-[#D2D9E2] bg-white px-4 text-sm font-bold text-[#071D49] transition-colors hover:border-[#1765A8] hover:bg-[#F1F5F9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1765A8]"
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
            className="min-h-11 min-w-[50px] rounded-lg border border-[#D2D9E2] bg-white px-3 text-sm font-bold text-[#071D49] hover:bg-slate-100"
            aria-label={isArabic ? "Switch to English" : "التبديل للعربية"}
          >
            {isArabic ? "EN" : "عربي"}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D2D9E2] bg-white text-[#071D49] transition-colors hover:border-[#1765A8] hover:bg-[#F1F5F9]"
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
              className="border-b border-[#E5EAF0] px-3 py-4 text-sm font-semibold text-[#071D49]"
            >
              {t("الرئيسية", "Home")}
            </NavLink>

            {/* Mobile Projects */}
            <div className="border-b border-[#E5EAF0]">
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
                  className="p-4 text-[#071D49]"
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
                      className="block border-t border-[#E5EAF0] bg-[#F7F8FA] px-9 py-3 text-sm font-medium text-[#344B70]"
                    >
                      {t(item.ar, item.en)}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile Properties */}
            <div className="border-b border-[#E5EAF0]">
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
                  className="p-4 text-[#071D49]"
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
                    <div key={item.type} className="border-t border-[#E5EAF0]">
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
                          className="p-3 text-[#071D49]"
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
                className="border-b border-[#E5EAF0] px-3 py-4 text-sm font-semibold text-[#071D49]"
              >
                {item.label}
              </NavLink>
            ))}

            <Link
              to="/contact"
              onClick={closeMenu}
              className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#071D49] px-5 text-sm font-bold text-white"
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
