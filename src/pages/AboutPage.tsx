
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpLeft,
  Building2,
  Compass,
  Handshake,
  Search,
  Target,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";

export default function AboutPage() {
  const { t, direction } = useI18n();
  const isArabic = direction === "rtl";

  const values = [
    {
      number: "01",
      icon: Search,
      title: t("الوضوح والشفافية", "Clarity & Transparency"),
      description: t(
        "نحرص على تقديم معلومات واضحة عن المشروعات والوحدات العقارية لمساعدتك على فهم الخيارات المتاحة.",
        "We aim to provide clear information about projects and properties so you can understand the available options."
      ),
    },
    {
      number: "02",
      icon: Target,
      title: t("فهم احتياجاتك", "Understanding Your Needs"),
      description: t(
        "لكل عميل احتياجات وخطط مختلفة، لذلك نبدأ بفهم هدفك قبل استكشاف الخيارات العقارية المناسبة.",
        "Every client has different needs and plans. We start by understanding your goals before exploring property options."
      ),
    },
    {
      number: "03",
      icon: Handshake,
      title: t("التواصل والاهتمام", "Communication & Care"),
      description: t(
        "نهتم بتسهيل التواصل والاستفسار ومساعدتك في الوصول إلى المعلومات التي تحتاجها لاتخاذ قرارك.",
        "We focus on making communication and enquiries easier, helping you access the information you need."
      ),
    },
  ];

  const services = [
    {
      icon: Building2,
      title: t("تسويق المشروعات العقارية", "Real Estate Project Marketing"),
      description: t(
        "عرض المشروعات العقارية والتعريف بمواقعها وتفاصيلها ومميزاتها.",
        "Presenting real estate projects, their locations, details and features."
      ),
    },
    {
      icon: Compass,
      title: t("عرض الوحدات العقارية", "Property Listings"),
      description: t(
        "استكشاف وحدات عقارية متنوعة والتعرف على المساحات والأسعار والتفاصيل المتاحة.",
        "Explore different properties and discover available areas, prices and details."
      ),
    },
    {
      icon: Handshake,
      title: t("التواصل والاستفسارات", "Enquiries & Communication"),
      description: t(
        "تسهيل وصول العملاء إلى قنوات التواصل للاستفسار عن المشروعات والوحدات.",
        "Helping clients reach the appropriate communication channels for property enquiries."
      ),
    },
  ];

  return (
    <div
      dir={direction}
      className="min-h-screen bg-white text-[#071D49]"
    >
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#071D49] px-5 pb-16 pt-36 text-white sm:px-8 md:pb-24 md:pt-44 lg:px-12">
          <div className="mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-[0.25em] text-[#C9C6FF]">
                BASMA MOSTAQBAL
              </p>

              <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-[1.4] sm:text-5xl md:text-6xl">
                {t(
                  "بصمة مستقبل.. نقرّب إليك فرصتك العقارية.",
                  "Basma Mostaqbal. Bringing your property opportunities closer."
                )}
              </h1>

              <p className="mt-7 max-w-xl text-base leading-9 text-white/75">
                {t(
                  "بصمة مستقبل منصة متخصصة في التسويق العقاري وعرض المشروعات والوحدات السكنية والاستثمارية. نساعدك على استكشاف الخيارات العقارية والتعرف على التفاصيل والتواصل للاستفسار.",
                  "Basma Mostaqbal is an independent real estate marketing brand presenting residential and investment projects and properties. We help you explore property options, discover details and get in touch with enquiries."
                )}
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  to="/properties"
                  className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-white px-6 text-sm font-bold text-[#071D49] transition hover:bg-[#C9C6FF]"
                >
                  {t("استكشف العقارات", "Explore Properties")}
                  {isArabic ? (
                    <ArrowLeft size={17} />
                  ) : (
                    <ArrowUpLeft size={17} />
                  )}
                </Link>

                <Link
                  to="/contact"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  {t("تواصل معنا", "Contact Us")}
                </Link>
              </div>
            </div>

            <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-white/10 sm:min-h-[460px]">
              <img
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
                alt={t(
                  "مشهد معماري لمشروع عقاري",
                  "Architectural view of a real estate property"
                )}
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
                width={1400}
                height={933}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#071D49]/80 via-transparent to-transparent" />

              <div className="absolute bottom-7 right-7 left-7">
                <p className="text-xs font-semibold tracking-widest text-[#C9C6FF]">
                  BASMA MOSTAQBAL
                </p>
                <p className="mt-2 text-xl font-bold text-white sm:text-2xl">
                  {t(
                    "استكشف.. قارن.. اختر",
                    "Explore. Discover. Choose."
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* About */}
        <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 md:py-28 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#7771C7]">
                {t("من نحن", "WHO WE ARE")}
              </p>

              <h2 className="mt-5 text-3xl font-bold leading-relaxed md:text-4xl">
                {t(
                  "علامة عقارية برؤية واضحة.",
                  "A real estate brand with a clear vision."
                )}
              </h2>
            </div>

            <div className="space-y-5 text-sm leading-9 text-slate-600 md:text-base">
              <p>
                {t(
                  "بصمة مستقبل هي علامة مستقلة متخصصة في التسويق العقاري، تهدف إلى تقديم تجربة واضحة لاستكشاف المشروعات والوحدات العقارية.",
                  "Basma Mostaqbal is an independent real estate marketing brand focused on providing a clear experience for exploring projects and properties."
                )}
              </p>

              <p>
                {t(
                  "نعمل على تقديم المعلومات الأساسية عن العقارات والمشروعات، من خلال عرض التفاصيل المتاحة وتسهيل وصول العملاء إلى قنوات التواصل والاستفسار.",
                  "We present essential information about properties and projects through available details and accessible communication channels."
                )}
              </p>

              <p>
                {t(
                  "نؤمن أن فهم احتياجات العميل ووضوح المعلومات يساعدان على جعل رحلة البحث عن العقار أكثر سهولة.",
                  "We believe that understanding client needs and providing clear information can make the property search journey easier."
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="bg-[#F7F7FB] px-5 py-20 sm:px-8 md:py-24 lg:px-12">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-xs font-bold tracking-[0.2em] text-[#7771C7]">
              {t("ماذا نقدم", "WHAT WE OFFER")}
            </p>

            <h2 className="mt-4 text-3xl font-bold md:text-4xl">
              {t(
                "خدماتنا في التسويق العقاري",
                "Our Real Estate Marketing Services"
              )}
            </h2>

            <p className="mt-5 max-w-2xl text-sm leading-8 text-slate-600">
              {t(
                "نوفر تجربة رقمية تساعدك على التعرف على المشروعات والوحدات العقارية والوصول إلى التفاصيل ووسائل التواصل.",
                "We provide a digital experience that helps you discover projects and properties, access details and find communication channels."
              )}
            </p>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {services.map((service, index) => {
                const Icon = service.icon;

                return (
                  <article
                    key={index}
                    className="rounded-2xl border border-[#E8E7F2] bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg sm:p-9"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#29245F] text-white">
                      <Icon size={25} />
                    </div>

                    <h3 className="mt-7 text-xl font-bold">
                      {service.title}
                    </h3>

                    <p className="mt-4 text-sm leading-8 text-slate-600">
                      {service.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 md:py-28 lg:px-12">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.2em] text-[#7771C7]">
              {t("ما يميز نهجنا", "OUR APPROACH")}
            </p>

            <h2 className="mt-5 text-3xl font-bold leading-relaxed md:text-4xl">
              {t(
                "تجربة عقارية تبدأ بفهم احتياجاتك.",
                "A property journey that starts with understanding your needs."
              )}
            </h2>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {values.map((value) => {
              const Icon = value.icon;

              return (
                <article
                  key={value.number}
                  className="border-t-2 border-[#29245F] bg-white py-7 sm:py-9"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold tracking-widest text-[#7771C7]">
                      {value.number}
                    </span>

                    <Icon size={23} className="text-[#29245F]" />
                  </div>

                  <h3 className="mt-7 text-xl font-bold">
                    {value.title}
                  </h3>

                  <p className="mt-4 text-sm leading-8 text-slate-600">
                    {value.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 pb-20 sm:px-8 md:pb-28 lg:px-12">
          <div className="mx-auto max-w-[1440px] overflow-hidden rounded-2xl bg-[#29245F] px-7 py-12 text-center text-white sm:px-12 sm:py-16">
            <p className="text-xs font-semibold tracking-[0.25em] text-[#C9C6FF]">
              BASMA MOSTAQBAL
            </p>

            <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-bold leading-relaxed md:text-4xl">
              {t(
                "هل تبحث عن عقارك القادم؟",
                "Looking for your next property?"
              )}
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-white/75">
              {t(
                "ابدأ باستكشاف المشروعات والوحدات العقارية، وتواصل معنا إذا كنت تحتاج إلى مزيد من التفاصيل.",
                "Start exploring projects and properties, and contact us if you need more information."
              )}
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/properties"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-7 text-sm font-bold text-[#29245F] transition hover:bg-[#C9C6FF]"
              >
                {t("تصفح العقارات", "Browse Properties")}
                {isArabic ? (
                  <ArrowLeft size={17} />
                ) : (
                  <ArrowUpLeft size={17} />
                )}
              </Link>

              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/40 px-7 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t("تواصل معنا", "Get in Touch")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
