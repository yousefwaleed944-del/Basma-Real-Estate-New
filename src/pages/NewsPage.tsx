import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
type Article = { id: string; slug: string; titleAr: string; titleEn: string; excerptAr?: string | null; excerptEn?: string | null; coverImageUrl?: string | null; publishedAt?: string | null; category?: { nameAr: string; nameEn: string } | null };
export default function NewsPage() {
  const { t, direction, language } = useI18n();
  const isArabic = language === "ar";
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => controller.abort(), 12000);
    setLoading(true);
    setError("");
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/api/news?limit=12`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`تعذر تحميل الأخبار (HTTP ${response.status}).`);
        const data = await response.json();
        if (active) setArticles(Array.isArray(data.items) ? data.items : []);
      } catch (e) {
        if (active) setError(controller.signal.aborted
          ? "الخادم تأخر في الاستجابة. تأكد من اتصال الـ API بقاعدة البيانات ثم أعد المحاولة."
          : e instanceof Error ? e.message : "تعذر تحميل الأخبار.");
      } finally {
        window.clearTimeout(timer);
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [reloadKey]);
  const filtered = useMemo(() => articles.filter(a => `${a.titleAr} ${a.titleEn} ${a.excerptAr || ""} ${a.excerptEn || ""}`.toLowerCase().includes(search.toLowerCase())), [articles, search]);
  return <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#101C32]"><Navbar/><main>
    <section className="bg-[#101C32] px-5 pb-14 pt-36 text-white sm:px-8 md:pb-20 md:pt-44 lg:px-12"><div className="mx-auto max-w-[1440px]"><p className="text-[10px] font-semibold tracking-[0.3em] text-[#C6A66B]">BASMA JOURNAL</p><h1 className="mt-5 max-w-3xl text-4xl font-medium leading-tight sm:text-5xl md:text-6xl">{t("أخبار ومقالات عقارية", "Real estate news & insights")}</h1><p className="mt-5 max-w-2xl text-sm leading-8 text-white/65">{t("تابع آخر الأخبار والتفاصيل المنشورة من فريق بصمة مستقبل.", "Read the latest articles published by Basma Real Estate.")}</p><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("ابحث في الأخبار...","Search news...")} className="mt-7 min-h-12 w-full max-w-lg border border-white/25 bg-white/5 px-4 text-sm text-white outline-none placeholder:text-white/45 focus:border-[#C6A66B]"/></div></section>
    <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 md:py-20 lg:px-12">{loading ? <p className="py-12 text-center">جارٍ تحميل الأخبار...</p> : error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error} <button type="button" onClick={() => setReloadKey(k => k + 1)} className="ms-3 underline font-bold">إعادة المحاولة</button></p> : <><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{filtered.map(a=><article key={a.id} className="group overflow-hidden rounded-2xl border border-[#E5E4F0] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><Link to={`/news/${encodeURIComponent(a.slug)}`} className="block aspect-[4/3] overflow-hidden bg-[#F0EFFB]">{a.coverImageUrl ? <img src={a.coverImageUrl} alt={isArabic ? a.titleAr : a.titleEn} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/> : <div className="flex h-full items-center justify-center text-sm text-slate-400">BASMA NEWS</div>}</Link><div className="p-6">{a.category && <p className="text-xs font-bold text-[#625BD0]">{isArabic ? a.category.nameAr : a.category.nameEn}</p>}<h2 className="mt-3 text-xl font-bold leading-8">{isArabic ? a.titleAr : a.titleEn}</h2><p className="mt-3 text-sm leading-7 text-slate-600">{(isArabic ? a.excerptAr : a.excerptEn) || (isArabic ? a.excerptEn : a.excerptAr) || ""}</p><Link to={`/news/${encodeURIComponent(a.slug)}`} className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#101C32] px-4 py-2 text-sm font-bold text-[#101C32] transition hover:bg-[#101C32] hover:text-white">{t("المزيد", "Read more")} ↗</Link></div></article>)}</div>{filtered.length===0&&<p className="py-10 text-sm text-slate-500">{t("لا توجد أخبار منشورة مطابقة.","No matching published articles.")}</p>}</>}</section>
  </main><Footer/></div>;
}
