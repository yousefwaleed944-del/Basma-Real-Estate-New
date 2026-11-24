
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ProjectShareActions from "../components/ProjectShareActions";
import { useI18n } from "../i18n/I18nContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

type ProjectCategory = "residential" | "commercial" | "administrative";
type CategoryFilter = "all" | ProjectCategory;

type ApiProject = {
  id: string;
  slug?: string | null;
  name: string;
  city: string;
  area?: string | null;
  summary?: string | null;
  description?: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | string;
  images?: string[] | null;
  startingPrice?: number | string | null;
  currency?: string | null;
  featured?: boolean;
  publishedAt?: string | null;
  createdAt?: string | null;
};

type Project = {
  id: string;
  detailKey: string;
  nameAr: string;
  nameEn: string;
  locationAr: string;
  locationEn: string;
  category: ProjectCategory;
  statusAr: string;
  statusEn: string;
  descriptionAr: string;
  descriptionEn: string;
  image: string;
  images: string[];
  tagAr: string;
  tagEn: string;
  startingPrice?: number;
};

const categories = [
  { value: "all", ar: "كل المشروعات", en: "All projects" },
  { value: "residential", ar: "سكني", en: "Residential" },
  { value: "commercial", ar: "تجاري", en: "Commercial" },
  { value: "administrative", ar: "إداري", en: "Administrative" },
] as const;

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85";

function getCategoryFromUrl(search: string): CategoryFilter {
  const params = new URLSearchParams(search);
  const value = params.get("category");

  if (
    value === "residential" ||
    value === "commercial" ||
    value === "administrative"
  ) {
    return value;
  }

  return "all";
}

function inferCategory(project: ApiProject): ProjectCategory {
  const text = `
    ${project.name}
    ${project.city}
    ${project.area || ""}
    ${project.summary || ""}
    ${project.description || ""}
  `.toLowerCase();

  if (
    /commercial|retail|mall|shop|تجار|محل|مول/.test(text)
  ) {
    return "commercial";
  }

  if (
    /administrative|office|business|clinic|medical|إدار|مكتب|عياد|طبي/.test(text)
  ) {
    return "administrative";
  }

  return "residential";
}

function toProject(project: ApiProject): Project {
  const images = Array.isArray(project.images)
    ? project.images.filter(
        (image): image is string =>
          typeof image === "string" && /^https?:\/\//i.test(image),
      )
    : [];

  const category = inferCategory(project);

  const statusAr =
    category === "commercial"
      ? "مشروع تجاري"
      : category === "administrative"
        ? "مشروع إداري"
        : "مشروع سكني";

  const statusEn =
    category === "commercial"
      ? "Commercial project"
      : category === "administrative"
        ? "Administrative project"
        : "Residential project";

  const city = project.area
    ? `${project.city}، ${project.area}`
    : project.city;

  return {
    id: project.id,
    detailKey: project.slug || project.id,
    nameAr: project.name,
    nameEn: project.name,
    locationAr: city,
    locationEn: city,
    category,
    statusAr,
    statusEn,
    descriptionAr:
      project.summary ||
      project.description ||
      "تواصل معنا لمعرفة تفاصيل المشروع والوحدات المتاحة.",
    descriptionEn:
      project.summary ||
      project.description ||
      "Contact our team to learn more about this project and available units.",
    image: images[0] || FALLBACK_IMAGE,
    images,
    tagAr: project.featured ? "مشروع مميز" : "فرص عقارية",
    tagEn: project.featured
      ? "Featured project"
      : "Real estate opportunity",
    ...(project.startingPrice !== null &&
    project.startingPrice !== undefined &&
    project.startingPrice !== ""
      ? { startingPrice: Number(project.startingPrice) }
      : {}),
  };
}

export default function ProjectsPage() {
  const { t, direction } = useI18n();
  const location = useLocation();

  const [category, setCategory] = useState<CategoryFilter>(() =>
    getCategoryFromUrl(location.search),
  );

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // تحديث التصنيف عند تغيير الرابط من القائمة الرئيسية
  useEffect(() => {
    setCategory(getCategoryFromUrl(location.search));
  }, [location.search]);

  // تحميل المشروعات من Backend
  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_BASE}/api/projects?page=1&limit=48`,
          {
            signal: controller.signal,
          },
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "تعذر تحميل المشروعات.");
        }

        const apiProjects: ApiProject[] = Array.isArray(data.items)
          ? data.items
          : [];

        setProjects(
          apiProjects
            .filter((item) => item.status === "PUBLISHED")
            .map(toProject),
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "تعذر الاتصال بالخادم.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProjects();

    return () => controller.abort();
  }, []);

  // فلترة المشروعات حسب التصنيف المختار
  const visibleProjects = useMemo(
    () =>
      category === "all"
        ? projects
        : projects.filter(
            (project) => project.category === category,
          ),
    [category, projects],
  );

  return (
    <div
      dir={direction}
      className="min-h-screen bg-[#FFFFFF] text-[#101C32]"
    >
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative isolate overflow-hidden bg-[#101C32] px-5 pb-20 pt-36 text-white md:pb-28 md:pt-44">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85"
            alt={t(
              "مشروعات عقارية بتصميم معماري معاصر",
              "Contemporary real estate developments",
            )}
            className="absolute inset-0 -z-30 h-full w-full object-cover"
          />

          <div className="absolute inset-0 -z-20 bg-[#101C32]/75" />

          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#101C32]/90 via-[#101C32]/60 to-transparent" />

          <div className="mx-auto max-w-7xl">
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.25em] text-[#C6A66B]">
              <span className="h-px w-10 bg-[#C6A66B]" />
              {t("مشروعات بصمة مستقبل", "BASMA MOSTAQBAL PROJECTS")}
            </p>

            <h1 className="mt-6 max-w-3xl text-4xl font-medium leading-tight tracking-tight sm:text-5xl md:text-7xl">
              {t(
                "مشروعات تصنع قيمة للمستقبل",
                "Places designed for what comes next",
              )}
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-8 text-white/80 md:text-base">
              {t(
                "استكشف مجموعة من الوجهات السكنية والتجارية والإدارية، واكتشف الخيارات التي تناسب أسلوب حياتك أو خططك الاستثمارية.",
                "Explore residential, commercial and administrative destinations to find options that fit your lifestyle or investment goals.",
              )}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/properties"
                className="inline-flex min-h-12 items-center justify-center bg-[#C6A66B] px-6 text-sm font-bold text-[#101C32] transition hover:bg-white"
              >
                {t("استكشف العقارات", "Explore properties")} ↗
              </Link>

              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center justify-center border border-white/45 px-6 text-sm font-semibold text-white transition hover:border-[#C6A66B] hover:text-[#C6A66B]"
              >
                {t("تواصل مع فريقنا", "Talk to our team")}
              </Link>
            </div>
          </div>
        </section>

        {/* Projects Section */}
        <section className="mx-auto max-w-7xl px-5 py-14 md:py-20">
          <div className="flex flex-col gap-6 border-b border-[#E5E3F0] pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.28em] text-[#6C68A0]">
                CURATED DESTINATIONS
              </p>

              <h2 className="mt-3 text-3xl font-medium tracking-tight md:text-4xl">
                {t("اكتشف مشروعاتنا", "Explore our projects")}
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                {t(
                  "المشروعات هنا تُحمّل مباشرة من قاعدة بيانات الموقع، وتظهر بعد نشرها من لوحة الإدارة.",
                  "Projects load directly from the site database and appear after being published in the admin dashboard.",
                )}
              </p>
            </div>

            <Link
              to="/properties"
              className="inline-flex min-h-11 items-center justify-center border border-[#C6A66B] px-5 text-sm font-semibold text-[#101C32] transition hover:bg-[#F0EFFB]"
            >
              {t("عرض العقارات المتاحة", "View available properties")} ↗
            </Link>
          </div>

          {/* Category Filters */}
          <div
            className="mt-7 flex flex-wrap gap-2"
            role="group"
            aria-label={t("تصفية المشروعات", "Filter projects")}
          >
            {categories.map((item) => {
              const active = category === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategory(item.value)}
                  aria-pressed={active}
                  className={`min-h-10 border px-5 text-sm font-semibold transition ${
                    active
                      ? "border-[#101C32] bg-[#101C32] text-white"
                      : "border-[#E0DFF0] bg-white text-slate-700 hover:border-[#C6A66B]"
                  }`}
                >
                  {t(item.ar, item.en)}
                </button>
              );
            })}
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mt-7 border border-red-200 bg-red-50 p-5 text-sm text-red-700"
            >
              {t(
                "تعذر تحميل المشروعات من الخادم. تأكد أن الـ Backend يعمل على المنفذ 4000.",
                "Could not load projects. Make sure the backend is running on port 4000.",
              )}{" "}
              {error}
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div className="mt-8 border border-[#E7E5F0] bg-white p-12 text-center text-slate-500">
              {t("جارٍ تحميل المشروعات...", "Loading projects...")}
            </div>
          ) : visibleProjects.length ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {visibleProjects.map((project, index) => (
                <article
                  key={project.id}
                  className={`group overflow-hidden border border-[#E7E5F0] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    index === 0 && visibleProjects.length > 2
                      ? "xl:col-span-2"
                      : ""
                  }`}
                >
                  <div
                    className={`relative overflow-hidden ${
                      index === 0 && visibleProjects.length > 2
                        ? "h-72 md:h-[390px]"
                        : "h-64"
                    }`}
                  >
                    <img
                      src={project.image}
                      alt={project.nameAr}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-[#101C32]/85 via-[#101C32]/10 to-transparent" />

                    <span
                      className="absolute top-5 bg-[#101C32]/85 px-4 py-2 text-[11px] font-semibold text-[#C6A66B]"
                      style={{
                        [direction === "rtl" ? "right" : "left"]: "20px",
                      }}
                    >
                      {t(project.tagAr, project.tagEn)}
                    </span>

                    <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-7">
                      <p className="text-xs font-medium text-[#C6A66B]">
                        {t(project.locationAr, project.locationEn)}
                      </p>

                      <h3 className="mt-2 text-2xl font-medium md:text-3xl">
                        {t(project.nameAr, project.nameEn)}
                      </h3>
                    </div>
                  </div>

                  <div className="p-6 md:p-7">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-[#101C32]">
                        {t(project.statusAr, project.statusEn)}
                      </span>

                      <span className="text-xs text-slate-400">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <p className="mt-3 min-h-[72px] text-sm leading-7 text-slate-600">
                      {t(
                        project.descriptionAr,
                        project.descriptionEn,
                      )}
                    </p>

                    {project.startingPrice !== undefined &&
                      Number.isFinite(project.startingPrice) && (
                        <p className="mt-3 text-sm font-bold text-[#101C32]">
                          {t("يبدأ من", "Starting from")}{" "}
                          {project.startingPrice.toLocaleString("en-US")}{" "}
                          {t("جنيه", "EGP")}
                        </p>
                      )}

                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link
                        to={`/properties?projectId=${encodeURIComponent(
                          project.id,
                        )}&project=${encodeURIComponent(project.nameAr)}`}
                        className="inline-flex min-h-11 items-center justify-center bg-[#101C32] px-5 text-sm font-semibold text-white transition hover:bg-[#101C32]"
                      >
                        {t("استكشف الوحدات", "Explore units")} ↗
                      </Link>

                      <Link
                        to={`/projects/${encodeURIComponent(project.detailKey)}`}
                        className="inline-flex min-h-11 items-center justify-center border border-[#D8D6E8] px-5 text-sm font-semibold text-[#101C32] transition hover:border-[#C6A66B]"
                      >
                        {t("اطلب التفاصيل", "Request details")}
                      </Link>
                    </div>

                    <ProjectShareActions
                      projectId={project.detailKey}
                      name={t(project.nameAr, project.nameEn)}
                      location={t(
                        project.locationAr,
                        project.locationEn,
                      )}
                      description={t(
                        project.descriptionAr,
                        project.descriptionEn,
                      )}
                      image={project.image}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border border-dashed border-[#D8D6E8] bg-white p-12 text-center">
              <h3 className="text-xl font-bold text-[#101C32]">
                {t(
                  "لا توجد مشروعات منشورة حاليًا",
                  "No published projects yet",
                )}
              </h3>

              <p className="mt-2 text-sm leading-7 text-slate-500">
                {t(
                  "أضف مشروعًا من لوحة الإدارة واجعل حالته «منشور» ليظهر هنا.",
                  "Add a project in the admin dashboard and set its status to Published to display it here.",
                )}
              </p>
            </div>
          )}

          {/* Bottom CTA */}
          <div className="mt-10 border border-[#E7E5F0] bg-[#F0EFFB] p-6 md:flex md:items-center md:justify-between md:gap-8 md:p-9">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] text-[#6C68A0]">
                YOUR NEXT MOVE
              </p>

              <h3 className="mt-3 text-2xl font-medium">
                {t(
                  "لم تجد المشروع المناسب بعد؟",
                  "Haven't found the right project yet?",
                )}
              </h3>

              <p className="mt-2 text-sm leading-7 text-slate-600">
                {t(
                  "أخبرنا باحتياجاتك وسيقوم فريقنا بمساعدتك في تضييق الاختيارات.",
                  "Tell us what you need and our team will help narrow down your options.",
                )}
              </p>
            </div>

            <Link
              to="/request-property"
              className="mt-5 inline-flex min-h-12 shrink-0 items-center justify-center bg-[#101C32] px-6 text-sm font-bold text-white transition hover:bg-[#101C32] md:mt-0"
            >
              {t("اطلب عقار بمواصفاتك", "Request a property")} ↗
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
