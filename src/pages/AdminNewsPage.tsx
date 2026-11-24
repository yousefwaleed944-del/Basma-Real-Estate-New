import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
type Status = "DRAFT" | "PUBLISHED" | "SCHEDULED" | "ARCHIVED";
type Article = {
  id: string; titleAr: string; titleEn: string; slug: string;
  excerptAr?: string | null; excerptEn?: string | null;
  contentAr: string; contentEn: string; coverImageUrl?: string | null;
  status: Status; publishedAt?: string | null; updatedAt?: string;
};
type Form = {
  titleAr: string; titleEn: string; slug: string;
  excerptAr: string; excerptEn: string; contentAr: string; contentEn: string;
  coverImageUrl: string; status: Status;
};
const EMPTY: Form = {
  titleAr: "", titleEn: "", slug: "", excerptAr: "", excerptEn: "",
  contentAr: "", contentEn: "", coverImageUrl: "", status: "DRAFT"
};
const labelStatus: Record<Status, string> = {
  DRAFT: "مسودة", PUBLISHED: "منشور", SCHEDULED: "مجدول", ARCHIVED: "مؤرشف"
};

export default function AdminNewsPage() {
  const [token, setToken] = useState(() => localStorage.getItem("basma-admin-token") || "");
  const [tokenDraft, setTokenDraft] = useState(token);
  const [items, setItems] = useState<Article[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const headers: Record<string, string> = {};
    if (init.body) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || data.error || `HTTP ${response.status}`);
    return data;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) { setItems([]); return; }
    setLoading(true); setError("");
    try {
      const data = await request("/api/admin/news?page=1&limit=100");
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل الأخبار."); }
    finally { setLoading(false); }
  }, [request, token]);
  useEffect(() => { void load(); }, [load]);

  function update<K extends keyof Form>(key: K, value: Form[K]) {
    setForm(old => ({ ...old, [key]: value }));
  }
  function edit(item: Article) {
    setEditingId(item.id);
    setForm({
      titleAr: item.titleAr || "", titleEn: item.titleEn || "", slug: item.slug || "",
      excerptAr: item.excerptAr || "", excerptEn: item.excerptEn || "",
      contentAr: item.contentAr || "", contentEn: item.contentEn || "",
      coverImageUrl: item.coverImageUrl || "", status: item.status || "DRAFT"
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setEditingId(null); setForm(EMPTY); setError(""); setNotice(""); }

  async function compressImage(file: File): Promise<File> {
    // Resize/compress locally before sending to Supabase to reduce upload time.
    if (!file.type.startsWith("image/")) throw new Error("اختر ملف صورة صالحًا.");
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("تعذر قراءة الصورة."));
      });
      const maxSide = 1600;
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذر تجهيز الصورة للرفع.");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error("تعذر ضغط الصورة.")), "image/jpeg", 0.82);
      });
      const baseName = file.name.replace(/\\.[^.]+$/, "") || "news-image";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function uploadImage(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("الصورة يجب أن تكون JPG أو PNG أو WEBP."); return;
    }
    if (!token) { setError("أدخل توكن الأدمن أولًا."); return; }
    setUploading(true); setError(""); setNotice("");
    try {
      const optimizedFile = await compressImage(file);
      const sizeBefore = (file.size / 1024 / 1024).toFixed(2);
      const sizeAfter = (optimizedFile.size / 1024 / 1024).toFixed(2);
      const response = await fetch(`${API_BASE}/api/admin/storage/project-image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": optimizedFile.type },
        body: optimizedFile
      });
      const data: any = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== "string") throw new Error(data.message || "تعذر رفع الصورة.");
      update("coverImageUrl", data.url);
      setNotice(`تم رفع الصورة بنجاح. الحجم قبل الضغط ${sizeBefore} MB، وبعد الضغط ${sizeAfter} MB.`);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر رفع الصورة."); }
    finally { setUploading(false); }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      if (!form.coverImageUrl) throw new Error("ارفع الصورة الرئيسية أولًا.");
      if (!form.excerptAr.trim()) throw new Error("اكتب ملخصًا قصيرًا بالعربي ليظهر على كارت الخبر.");
      // English fields are optional. If left empty, reuse Arabic text so the article
      // still satisfies the API/database and remains visible in both languages.
      const payload = {
        ...form,
        titleAr: form.titleAr.trim(),
        titleEn: form.titleEn.trim() || form.titleAr.trim(),
        excerptAr: form.excerptAr.trim(),
        excerptEn: form.excerptEn.trim() || form.excerptAr.trim(),
        contentAr: form.contentAr.trim(),
        contentEn: form.contentEn.trim() || form.contentAr.trim(),
        categoryId: null,
        featured: false,
      };
      await request(editingId ? `/api/admin/news/${editingId}` : "/api/admin/news", {
        method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload)
      });
      setNotice(editingId ? "تم تحديث الخبر بنجاح." : "تم نشر/حفظ الخبر بنجاح.");
      reset(); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر حفظ الخبر."); }
    finally { setSaving(false); }
  }

  async function remove(item: Article) {
    if (!confirm(`هل تريد حذف الخبر «${item.titleAr}» نهائيًا؟`)) return;
    setError(""); setNotice("");
    try {
      await request(`/api/admin/news/${item.id}`, { method: "DELETE" });
      setNotice("تم حذف الخبر."); await load();
      if (editingId === item.id) reset();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر حذف الخبر."); }
  }

  const input = "mt-2 w-full rounded-xl border border-[#DAD8EC] bg-white px-4 py-3 text-sm text-[#101C32] outline-none focus:border-[#625BD0] focus:ring-2 focus:ring-[#C6A66B]/40";
  const button = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#101C32] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";
  return <main dir="rtl" className="min-h-screen bg-[#FFFFFF] px-4 py-8 text-[#101C32] sm:px-7">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-3xl bg-gradient-to-l from-[#101C32] to-[#393278] p-6 text-white sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold tracking-widest text-[#C6A66B]">BASMA REAL ESTATE</p><h1 className="mt-2 text-3xl font-black">إدارة الأخبار والمقالات</h1><p className="mt-2 text-sm leading-7 text-white/75">أضف صورة وعنوانًا وملخصًا، ثم اكتب التفاصيل التي تظهر عند فتح الخبر.</p></div>
          <Link to="/news" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold hover:bg-white/10">عرض الأخبار المنشورة ↗</Link>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      <section className="rounded-2xl border border-[#E7E5F2] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-black">{editingId ? "تعديل الخبر" : "إضافة خبر جديد"}</h2>
        <form onSubmit={save} className="mt-5 space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold">عنوان الخبر بالعربي *<input required maxLength={240} className={input} value={form.titleAr} onChange={e => update("titleAr", e.target.value)} placeholder="اكتب عنوان الخبر" /></label>
            <label className="text-sm font-bold">عنوان الخبر بالإنجليزي (اختياري)<input dir="ltr" maxLength={240} className={input} value={form.titleEn} onChange={e => update("titleEn", e.target.value)} placeholder="اختياري — لو تركته فارغًا سيُستخدم العنوان العربي" /></label>
          </div>
          <label className="block text-sm font-bold">الصورة الرئيسية للخبر *
            <input className={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ""; }} />
            <span className="mt-2 block text-xs font-normal text-slate-500">ارفع صورة JPG أو PNG أو WEBP بحد أقصى 5 ميجابايت.</span>
          </label>
          <label className="block text-sm font-bold">أو رابط الصورة<input dir="ltr" type="url" className={input} value={form.coverImageUrl} onChange={e => update("coverImageUrl", e.target.value)} placeholder="https://..." /></label>
          {form.coverImageUrl && <img src={form.coverImageUrl} alt="معاينة صورة الخبر" className="max-h-80 w-full rounded-xl border border-slate-200 object-contain bg-slate-50" />}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold">ملخص قصير بالعربي<textarea rows={3} maxLength={500} className={input} value={form.excerptAr} onChange={e => update("excerptAr", e.target.value)} placeholder="ده النص اللي هيظهر على كارت الخبر..." /></label>
            <label className="text-sm font-bold">الملخص بالإنجليزي (اختياري)<textarea dir="ltr" rows={3} maxLength={500} className={input} value={form.excerptEn} onChange={e => update("excerptEn", e.target.value)} placeholder="اختياري — يمكن تركه فارغًا" /></label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold">تفاصيل الخبر بالعربي *<textarea required rows={10} className={input} value={form.contentAr} onChange={e => update("contentAr", e.target.value)} placeholder="اكتب تفاصيل الخبر كاملة، وافصل بين الفقرات بسطر فارغ." /></label>
            <label className="text-sm font-bold">تفاصيل الخبر بالإنجليزي (اختياري)<textarea dir="ltr" rows={10} className={input} value={form.contentEn} onChange={e => update("contentEn", e.target.value)} placeholder="اختياري — لو تركته فارغًا ستظهر التفاصيل العربية أيضًا" /></label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-bold">الرابط المختصر (اختياري)<input dir="ltr" className={input} value={form.slug} onChange={e => update("slug", e.target.value)} placeholder="article-title" /></label>
            <label className="text-sm font-bold">حالة الخبر<select className={input} value={form.status} onChange={e => update("status", e.target.value as Status)}><option value="DRAFT">مسودة</option><option value="PUBLISHED">منشور</option><option value="ARCHIVED">مؤرشف</option></select></label>
          </div>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button disabled={!token || saving || uploading} className={button}>{saving ? "جارٍ الحفظ..." : editingId ? "حفظ التعديلات" : "حفظ الخبر"}</button>
            {editingId && <button type="button" onClick={reset} className="rounded-xl border border-[#DAD8EC] px-5 py-3 text-sm font-bold">إلغاء التعديل</button>}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#E7E5F2] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">الأخبار الحالية</h2><p className="mt-1 text-sm text-slate-500">اضغط تعديل لتغيير الخبر أو حذف لحذفه نهائيًا.</p></div><button type="button" disabled={!token || loading} onClick={() => void load()} className="rounded-xl border border-[#DAD8EC] px-4 py-2 text-sm font-bold">تحديث القائمة</button></div>
        {!token && <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={e => { e.preventDefault(); const next = tokenDraft.trim(); localStorage.setItem("basma-admin-token", next); setToken(next); setNotice("تم حفظ اتصال الأدمن."); }}><input type="password" className={input} value={tokenDraft} onChange={e => setTokenDraft(e.target.value)} placeholder="الصق توكن الأدمن هنا" /><button className={button}>حفظ الاتصال</button></form>}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(item => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#E7E5F2] bg-white">
            {item.coverImageUrl ? <img src={item.coverImageUrl} alt="" className="h-44 w-full object-cover" /> : <div className="flex h-44 items-center justify-center bg-[#F0EEFF] text-[#101C32]">لا توجد صورة</div>}
            <div className="p-4"><div className="flex items-center justify-between gap-2"><span className="rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold">{labelStatus[item.status]}</span><span className="text-xs text-slate-400">{item.updatedAt ? new Date(item.updatedAt).toLocaleDateString("ar-EG") : ""}</span></div>
              <h3 className="mt-3 font-black leading-7">{item.titleAr}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{item.excerptAr || item.contentAr}</p>
              <div className="mt-4 flex gap-2"><button type="button" onClick={() => edit(item)} className="flex-1 rounded-lg border border-[#DAD8EC] px-3 py-2 text-sm font-bold">تعديل</button><button type="button" onClick={() => void remove(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-600">حذف</button><Link to={`/news/${encodeURIComponent(item.slug)}`} className="rounded-lg bg-[#101C32] px-3 py-2 text-sm font-bold text-white">عرض</Link></div>
            </div>
          </article>)}
        </div>
        {!loading && token && items.length === 0 && <p className="py-10 text-center text-sm text-slate-500">لا توجد أخبار لعرضها.</p>}
      </section>
    </div>
  </main>;
}
