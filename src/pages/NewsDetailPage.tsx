import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
type Block = { textAr?: string; textEn?: string; imageUrl?: string | null };
type Article = {
  id: string; slug: string; titleAr: string; titleEn: string;
  excerptAr?: string | null; excerptEn?: string | null;
  contentAr: string; contentEn: string; coverImageUrl?: string | null;
  publishedAt?: string | null; contentBlocks?: Block[] | null;
  category?: { nameAr: string; nameEn: string } | null;
};
export default function NewsDetailPage() {
  const { slug = "" } = useParams();
  const { t, direction, language } = useI18n();
  const isArabic = language === "ar";
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/api/news/${encodeURIComponent(slug)}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "تعذر تحميل تفاصيل الخبر.");
        if (active) setArticle(data);
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "تعذر تحميل الخبر."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [slug]);

  const title = article ? (isArabic ? article.titleAr : article.titleEn || article.titleAr) : "";
  const content = article ? (isArabic ? article.contentAr : article.contentEn || article.contentAr) : "";
  const excerpt = article ? (isArabic ? article.excerptAr : article.excerptEn || article.excerptAr) : "";
  const blocks = article?.contentBlocks || [];
  return <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]"><Navbar/><main className="pb-16 pt-28 sm:pt-36">
    <div className="mx-auto max-w-5xl px-4 sm:px-7">
      <Link to="/news" className="inline-flex items-center gap-2 text-sm font-bold text-[#625BD0] hover:underline">→ {t("العودة للأخبار", "Back to news")}</Link>
      {loading ? <p className="py-20 text-center">جارٍ تحميل الخبر...</p> : error || !article ? <p role="alert" className="mt-6 rounded-xl bg-red-50 p-5 text-red-700">{error || "الخبر غير موجود."}</p> : <article className="mt-6 overflow-hidden rounded-3xl border border-[#E7E5F2] bg-white shadow-sm">
        {article.coverImageUrl && <img src={article.coverImageUrl} alt={title} className="max-h-[620px] w-full bg-[#F0EEFF] object-cover"/>}
        <div className="px-5 py-7 sm:px-10 sm:py-10">
          {article.category && <p className="text-sm font-extrabold text-[#625BD0]">{isArabic ? article.category.nameAr : article.category.nameEn}</p>}
          <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl md:text-5xl">{title}</h1>
          {article.publishedAt && <p className="mt-4 text-sm text-slate-500">{new Date(article.publishedAt).toLocaleDateString(isArabic ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" })}</p>}
          {excerpt && <p className="mt-6 border-r-4 border-[#625BD0] bg-[#F8F7FC] px-4 py-4 text-lg font-medium leading-9 text-slate-700">{excerpt}</p>}
          <div className="mt-8 whitespace-pre-line text-base leading-9 text-slate-700 sm:text-lg">{content}</div>
          {blocks.map((block, i) => <section key={i} className="mt-8 space-y-4">{(isArabic ? block.textAr : block.textEn || block.textAr) && <p className="whitespace-pre-line text-base leading-9 text-slate-700 sm:text-lg">{isArabic ? block.textAr : block.textEn || block.textAr}</p>}{block.imageUrl && <img src={block.imageUrl} alt="" loading="lazy" className="max-h-[560px] w-full rounded-2xl object-cover"/>}</section>)}
        </div>
      </article>}
    </div>
  </main><Footer/></div>;
}
