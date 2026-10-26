
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowUpLeft, ArrowUpRight } from "lucide-react";

type Language = "ar" | "en";

const translations = {
  ar: {
    home: "الرئيسية",
    properties: "العقارات",
    projects: "المشروعات",
    about: "من نحن",
    news: "الأخبار",
    contact: "تواصل معنا",
    consultation: "احجز استشارة",
    language: "EN",
    menuOpen: "فتح القائمة",
    menuClose: "إغلاق القائمة",
    logoAlt: "بصمة المستقبل للتسويق العقاري",
  },
  en: {
    home: "Home",
    properties: "Properties",
    projects: "Projects",
    about: "About Us",
    news: "News",
    contact: "Contact Us",
    consultation: "Book a Consultation",
    language: "عربي",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    logoAlt: "Basma Mostaqbal Real Estate",
  },
};

export default function Navbar() {
  const [language, setLanguage] = useState<Language>(() => {
    const savedLanguage = localStorage.getItem("basma-language");
    return savedLanguage === "en" ? "en" : "ar";
  });

  const [menuOpen, setMenuOpen] = useState(false);

  const isArabic = language === "ar";
  const t = translations[language];
  const direction = isArabic ? "rtl" : "ltr";

  const navItems = [
    { label: t.home, path: "/" },
    { label: t.properties, path: "/properties" },
    { label: t.projects, path: "/projects" },
    { label: t.about, path: "/about" },
    { label: t.news, path: "/news" },
    { label: t.contact, path: "/contact" },
  ];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    localStorage.setItem("basma-language", language);
  }, [language, direction]);

  function changeLanguage() {
    setLanguage((current) => (current === "ar" ? "en" : "ar"));
    setMenuOpen(false);
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap py-3 text-sm font-semibold transition-colors duration-200
    after:absolute after:bottom-0 after:start-0 after:h-0.5
    after:bg-[#29245F] after:transition-all after:duration-300
    ${
      isActive
        ? "text-[#29245F] after:w-full"
        : "text-slate-600 after:w-0 hover:text-[#29245F] hover:after:w-full"
    }`;

  return (
    <header
      dir={direction}
      className="sticky top-0 z-50 w-full border-b border-[#29245F]/10 bg-white/95 shadow-sm backdrop-blur-md"
    >
      <nav
        className="mx-auto flex min-h-[88px] max-w-[1440px] items-center justify-between gap-5 px-5 py-3 lg:px-10"
        aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"}
      >
        {/* Logo */}
        <Link
          to="/"
          className="flex shrink-0 items-center"
          aria-label={t.logoAlt}
          onClick={() => setMenuOpen(false)}
        >
          <img
            src="/basma-mostaqbal-logo.png"
            alt={t.logoAlt}
            className="h-[66px] w-auto max-w-[175px] object-contain"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-6 xl:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={linkClass}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          <button
            type="button"
            onClick={changeLanguage}
            className="min-w-[52px] rounded-lg border border-[#29245F]/20 px-3 py-2 text-sm font-bold text-[#29245F] transition hover:bg-[#C9C6FF]/30"
            aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
          >
            {t.language}
          </button>

          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-lg bg-[#29245F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#171441]"
          >
            {t.consultation}
            {isArabic ? (
              <ArrowUpLeft size={17} />
            ) : (
              <ArrowUpRight size={17} />
            )}
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={changeLanguage}
            className="min-w-[52px] rounded-lg border border-[#29245F]/20 px-3 py-2 text-sm font-bold text-[#29245F] transition hover:bg-[#C9C6FF]/30"
          >
            {t.language}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#29245F]/15 text-[#29245F] transition hover:bg-[#C9C6FF]/20"
            aria-label={menuOpen ? t.menuClose : t.menuOpen}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-[#29245F]/10 bg-white px-5 pb-5 pt-3 shadow-lg xl:hidden"
          dir={direction}
        >
          <div className="mx-auto flex max-w-[1440px] flex-col">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `border-b border-slate-100 px-3 py-4 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#C9C6FF]/20 text-[#29245F]"
                      : "text-slate-600 hover:bg-[#F7F7FB] hover:text-[#29245F]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <Link
              to="/contact"
              onClick={() => setMenuOpen(false)}
              className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-[#29245F] px-5 py-3.5 font-bold text-white transition hover:bg-[#171441]"
            >
              {t.consultation}
              {isArabic ? (
                <ArrowUpLeft size={18} />
              ) : (
                <ArrowUpRight size={18} />
              )}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
