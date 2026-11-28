import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  RefreshCw,
  Save,
  ImagePlus,
  X,
  Pencil,
  Trash2,
  UploadCloud,
  Star,
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const TOKEN_KEY = "basma-admin-token";
const MAX_IMAGES = 10;

type ProjectStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type Developer = { id: string; name: string };
type Project = {
  developerId?: string | null; developer?: Developer | null; deliveryDate?: string | null; paymentPlan?: string | null;
  id: string;
  name: string;
  slug?: string | null;
  city: string;
  area?: string | null;
  summary?: string | null;
  description?: string | null;
  status: ProjectStatus | string;
  startingPrice?: string | number | null;
  currency?: string | null;
  featured?: boolean;
  images?: string[] | null;
  unitTypes?: ProjectUnitType[] | null;
  _count?: { units?: number };
};

type ProjectUnitType = { id: string; type: string; bedrooms: string; areaMin: string; areaMax: string };
const EMPTY_UNIT_TYPE: ProjectUnitType = { id: "", type: "APARTMENT", bedrooms: "0", areaMin: "", areaMax: "" };

type ProjectForm = {
  name: string;
  city: string;
  area: string;
  summary: string;
  startingPrice: string;
  status: ProjectStatus;
  featured: boolean;
  developerId: string; deliveryDate: string; paymentPlan: string;
};

const EMPTY_FORM: ProjectForm = {
  name: "",
  city: "",
  area: "",
  summary: "",
  startingPrice: "",
  status: "DRAFT",
  featured: false,
  developerId: "", deliveryDate: "", paymentPlan: "",
};

async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxDimension = 2000;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تجهيز الصورة للضغط.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("تعذر ضغط الصورة.")),
        "image/webp",
        0.78,
      );
    });
    return blob;
  } finally {
    bitmap.close();
  }
}

function statusLabel(status: string) {
  if (status === "PUBLISHED") return "منشور";
  if (status === "ARCHIVED") return "مؤرشف";
  return "مسودة";
}

export default function AdminProjectsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Project[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [newDeveloper, setNewDeveloper] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<ProjectForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [unitTypes, setUnitTypes] = useState<ProjectUnitType[]>([]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        logout();
        return;
      }
      const response = await fetch(`${API_BASE}/api/admin/projects?page=1&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({})) as { items?: Project[]; message?: string };
      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }
      if (!response.ok) throw new Error(data.message || "تعذر تحميل المشروعات.");
      setItems(Array.isArray(data.items) ? data.items : []);
      const devResponse = await fetch(`${API_BASE}/api/admin/developers`, { headers: { Authorization: `Bearer ${token}` } });
      const devData = await devResponse.json().catch(() => ({})) as { items?: Developer[] };
      if (devResponse.ok) setDevelopers(Array.isArray(devData.items) ? devData.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحميل المشروعات.");
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setImages([]);
    setExistingImages([]);
    setUnitTypes([]);
    setError("");
    setNotice("");
  }

  function editProject(project: Project) {
    setEditingId(project.id);
    setForm({
      name: project.name || "",
      city: project.city || "",
      area: project.area || "",
      summary: project.summary || "",
      startingPrice: project.startingPrice == null ? "" : String(project.startingPrice),
      status: project.status === "PUBLISHED" || project.status === "ARCHIVED" ? project.status : "DRAFT",
      featured: Boolean(project.featured),
      developerId: project.developerId || project.developer?.id || "",
      deliveryDate: project.deliveryDate ? String(project.deliveryDate).slice(0, 10) : "",
      paymentPlan: project.paymentPlan || "",
    });
    setUnitTypes(Array.isArray(project.unitTypes) ? project.unitTypes.map((item) => ({ id: item.id || "", type: item.type || "OTHER", bedrooms: String(item.bedrooms ?? 0), areaMin: String(item.areaMin ?? ""), areaMax: String(item.areaMax ?? "") })) : []);
    setExistingImages(Array.isArray(project.images) ? project.images.filter((url) => typeof url === "string") : []);
    setImages([]);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function removeExistingImage(url: string) {
    setExistingImages((current) => current.filter((image) => image !== url));
  }

  async function uploadSelectedImages(token: string): Promise<string[]> {
    return Promise.all(images.map(async (file) => {
      const compressed = await compressImage(file);
      if (compressed.size > 5 * 1024 * 1024) {
        throw new Error(`الصورة ${file.name} أكبر من الحد المسموح (5 ميجابايت) بعد الضغط.`);
      }
      const response = await fetch(`${API_BASE}/api/admin/storage/project-image`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "image/webp",
        },
        body: compressed,
      });
      const data = await response.json().catch(() => ({})) as { url?: string; message?: string };
      if (response.status === 401 || response.status === 403) {
        logout();
        throw new Error("انتهت جلسة الإدارة. سجّل الدخول مرة أخرى.");
      }
      if (!response.ok || !data.url) {
        throw new Error(data.message || `تعذر رفع الصورة ${file.name}.`);
      }
      return data.url;
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setUploading(images.length > 0);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        logout();
        return;
      }
      const uploadedImages = await uploadSelectedImages(token);
      setUploading(false);
      const payload = {
        name: form.name.trim(),
        city: form.city.trim(),
        area: form.area.trim() || null,
        summary: form.summary.trim() || null,
        startingPrice: form.startingPrice === "" ? null : Number(form.startingPrice),
        status: form.status,
        featured: form.featured,
        developerId: form.developerId || null,
        deliveryDate: form.deliveryDate || null,
        paymentPlan: form.paymentPlan.trim() || null,
        images: [...existingImages, ...uploadedImages],
        unitTypes: unitTypes.map(({ type, bedrooms, areaMin, areaMax }) => ({ type, bedrooms: Number(bedrooms || 0), areaMin: Number(areaMin), areaMax: Number(areaMax) })),
      };
      const response = await fetch(
        editingId
          ? `${API_BASE}/api/admin/projects/${encodeURIComponent(editingId)}`
          : `${API_BASE}/api/admin/projects`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }
      if (!response.ok) throw new Error(data.message || "تعذر حفظ المشروع.");
      resetForm();
      setNotice(editingId ? "تم تحديث المشروع بنجاح." : "تم إنشاء المشروع بنجاح.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء حفظ المشروع.");
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  async function deleteProject(project: Project) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف مشروع «${project.name}»؟ قد يرفض الخادم الحذف إذا كانت هناك وحدات مرتبطة به.`,
    );
    if (!confirmed) return;
    setBusyId(project.id);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        logout();
        return;
      }
      const response = await fetch(`${API_BASE}/api/admin/projects/${encodeURIComponent(project.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }
      if (!response.ok) throw new Error(data.message || "تعذر حذف المشروع.");
      if (editingId === project.id) resetForm();
      setNotice("تم حذف المشروع.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حذف المشروع.");
    } finally {
      setBusyId("");
    }
  }

  const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] bg-white px-3 text-sm outline-none transition focus:border-[#071D49] focus:ring-2 focus:ring-[#A6A9AE]/40";

  return (
    <main dir="rtl" className="min-h-screen bg-[#FFFFFF] px-4 py-8 text-[#071D49] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-medium text-[#071D49] hover:text-[#071D49]">
          <ArrowRight size={16} /> العودة للوحة التحكم
        </Link>

        <header className="my-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#071D49] p-6 text-white sm:p-8">
          <div>
            <p className="text-sm font-semibold text-[#A6A9AE]">إدارة المشروعات</p>
            <h1 className="mt-2 text-3xl font-bold">المشروعات العقارية</h1>
            <p className="mt-2 text-sm leading-6 text-white/75">أضف المشروعات وصورها، وعدّل بياناتها وحالة نشرها من مكان واحد.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold hover:bg-white/10 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> تحديث المشروعات
          </button>
        </header>

        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

        <form onSubmit={save} className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-xl font-bold">{editingId ? "تعديل بيانات المشروع" : "إضافة مشروع جديد"}</h2>
              <p className="mt-1 text-sm text-slate-500">الاسم والمدينة مطلوبان. يمكنك إضافة حتى 10 صور للمشروع.</p>
            </div>
            {editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-gray-50">إلغاء التعديل</button>}
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold">اسم المشروع *
              <input required maxLength={180} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="مثال: كمبوند ..." />
            </label>
            <label className="text-sm font-semibold">المدينة *
              <input required maxLength={120} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} placeholder="مثال: القاهرة الجديدة" />
            </label>
            <label className="text-sm font-semibold">المنطقة
              <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={inputClass} placeholder="مثال: التجمع الخامس" />
            </label>
            <label className="text-sm font-semibold">السعر الابتدائي بالجنيه
              <input type="number" min="0" step="0.01" value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} className={inputClass} placeholder="اختياري" />
            </label>
            <label className="text-sm font-semibold">المطور العقاري
              <select value={form.developerId} onChange={(e) => setForm({ ...form, developerId: e.target.value })} className={inputClass}><option value="">بدون مطور محدد</option>{developers.map((developer) => <option key={developer.id} value={developer.id}>{developer.name}</option>)}</select>
            </label>
            <label className="text-sm font-semibold">موعد التسليم
              <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className={inputClass} />
            </label>
            <label className="text-sm font-semibold">حالة المشروع
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })} className={inputClass}>
                <option value="DRAFT">مسودة</option>
                <option value="PUBLISHED">منشور</option>
                <option value="ARCHIVED">مؤرشف</option>
              </select>
            </label>
            <label className="flex items-center gap-3 self-end rounded-xl border border-[#E5EAF0] p-3 text-sm font-semibold">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-[#071D49]" />
              <Star size={17} className="text-[#071D49]" /> مشروع مميز
            </label>
            <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">خطة السداد
              <textarea rows={3} value={form.paymentPlan} onChange={(e) => setForm({ ...form, paymentPlan: e.target.value })} className={`${inputClass} py-3`} placeholder="مثال: مقدم 10% والباقي على 6 سنوات" />
            </label>
            <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">نبذة قصيرة
              <textarea rows={3} maxLength={500} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className={`${inputClass} py-3`} placeholder="اكتب نبذة مختصرة تظهر في صفحة المشروعات..." />
            </label>

            <section className="rounded-xl border border-[#DCE4ED] p-4 sm:col-span-2 lg:col-span-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="font-bold">أنواع الوحدات والمساحات</h3><p className="mt-1 text-xs text-slate-500">تصنيفات ونطاقات المساحات، وليست وحدات فعلية.</p></div>
                <button type="button" onClick={() => setUnitTypes((current) => [...current, { ...EMPTY_UNIT_TYPE, id: `${Date.now()}-${current.length}` }])} className="rounded-lg bg-[#071D49] px-3 py-2 text-sm font-semibold text-white">إضافة نوع وحدة</button>
              </div>
              {unitTypes.length === 0 ? <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">لم تتم إضافة أنواع وحدات بعد.</p> : <div className="space-y-3">
                {unitTypes.map((item, index) => <div key={item.id || index} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="text-xs font-semibold">نوع الوحدة<select value={item.type} onChange={(e) => setUnitTypes((current) => current.map((x, i) => i === index ? { ...x, type: e.target.value } : x))} className={inputClass}>
                    <option value="APARTMENT">Apartment / شقة</option><option value="DUPLEX">Duplex / دوبلكس</option><option value="FAMILY_APARTMENT">Family Apartment</option><option value="TOWNHOUSE">Town House</option><option value="TWIN_HOUSE">Twin House</option><option value="VILLA">Villa / فيلا</option><option value="CHALET">Chalet / شاليه</option><option value="SERVICE_APARTMENT">Service Apartment</option><option value="CABANA">Cabana</option><option value="LOFT">Loft</option><option value="STUDIO">Studio</option><option value="OTHER">Other</option>
                  </select></label>
                  <label className="text-xs font-semibold">غرف النوم<input type="number" min="0" value={item.bedrooms} onChange={(e) => setUnitTypes((current) => current.map((x, i) => i === index ? { ...x, bedrooms: e.target.value } : x))} className={inputClass} /></label>
                  <label className="text-xs font-semibold">أقل مساحة (م²)<input type="number" min="0" step="0.01" value={item.areaMin} onChange={(e) => setUnitTypes((current) => current.map((x, i) => i === index ? { ...x, areaMin: e.target.value } : x))} className={inputClass} /></label>
                  <label className="text-xs font-semibold">أكبر مساحة (م²)<input type="number" min="0" step="0.01" value={item.areaMax} onChange={(e) => setUnitTypes((current) => current.map((x, i) => i === index ? { ...x, areaMax: e.target.value } : x))} className={inputClass} /></label>
                  <div className="flex items-end"><button type="button" onClick={() => setUnitTypes((current) => current.filter((_, i) => i !== index))} className="min-h-11 w-full rounded-xl border border-red-200 px-3 text-sm font-semibold text-red-700">حذف النوع</button></div>
                </div>)}
              </div>}
            </section>

            <div className="rounded-xl border border-dashed border-[#DCE4ED] p-4 sm:col-span-2 lg:col-span-3">
              <label className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold">
                <ImagePlus size={19} className="text-[#071D49]" /> إضافة صور المشروع
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="block max-w-full text-xs" onChange={(e) => {
                  const selected = Array.from(e.target.files || []);
                  const remaining = Math.max(0, MAX_IMAGES - existingImages.length);
                  setImages(selected.slice(0, remaining));
                  if (selected.length > remaining) setError(`الحد الأقصى ${MAX_IMAGES} صور للمشروع.`);
                  else setError("");
                  e.currentTarget.value = "";
                }} />
              </label>
              <p className="mt-2 text-xs leading-6 text-slate-500">الصور تُضغط إلى WebP ثم تُرفع إلى التخزين، وبعدها تُحفظ روابطها مع المشروع. الحد الأقصى 5 ميجابايت للصورة بعد الضغط.</p>
              {(existingImages.length > 0 || images.length > 0) && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {existingImages.map((url) => <div key={url} className="relative overflow-hidden rounded-xl border border-[#E5EAF0]">
                  <img src={url} alt="صورة محفوظة للمشروع" className="h-28 w-full object-cover" />
                  <button type="button" onClick={() => removeExistingImage(url)} aria-label="إزالة الصورة المحفوظة" className="absolute left-2 top-2 rounded-full bg-white/95 p-1.5 text-red-600 shadow"><X size={15} /></button>
                  <span className="block truncate px-2 py-1 text-xs text-slate-500">صورة محفوظة</span>
                </div>)}
                {images.map((file, index) => <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-xl border border-[#E5EAF0]">
                  <img src={URL.createObjectURL(file)} alt={file.name} className="h-28 w-full object-cover" />
                  <button type="button" onClick={() => setImages((current) => current.filter((_, i) => i !== index))} aria-label="إزالة الصورة الجديدة" className="absolute left-2 top-2 rounded-full bg-white/95 p-1.5 text-red-600 shadow"><X size={15} /></button>
                  <span className="block truncate px-2 py-1 text-xs text-slate-500">{file.name}</span>
                </div>)}
              </div>}
              <p className="mt-3 text-xs text-slate-500">الصور المحددة: {existingImages.length + images.length} / {MAX_IMAGES}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 rounded-xl border border-[#E5EAF0] p-3">
            <input value={newDeveloper} onChange={(e) => setNewDeveloper(e.target.value)} placeholder="إضافة مطور جديد" className="min-h-10 flex-1 rounded-lg border border-[#DCE4ED] px-3 text-sm" />
            <button type="button" onClick={async () => { const name = newDeveloper.trim(); if (!name) return; const token = localStorage.getItem(TOKEN_KEY); if (!token) return logout(); const response = await fetch(`${API_BASE}/api/admin/developers`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ name }) }); const data = await response.json().catch(() => ({})) as Developer & { message?: string }; if (!response.ok) { setError(data.message || "تعذر إضافة المطور."); return; } setDevelopers((current) => [...current, data]); setForm((current) => ({ ...current, developerId: data.id })); setNewDeveloper(""); setNotice("تمت إضافة المطور وربطه بالمشروع."); }} className="rounded-lg bg-[#071D49] px-4 py-2 text-sm font-semibold text-white">إضافة المطور</button>
          </div>

          <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
            {editingId && <button type="button" onClick={resetForm} className="min-h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-slate-600 hover:bg-gray-50">إلغاء</button>}
            <button type="submit" disabled={saving || uploading || !form.name.trim() || !form.city.trim() || existingImages.length + images.length > MAX_IMAGES} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#071D49] px-6 text-sm font-semibold text-white hover:bg-[#071D49] disabled:cursor-not-allowed disabled:opacity-60">
              {uploading ? <UploadCloud size={17} /> : <Save size={17} />}
              {uploading ? "جارٍ ضغط ورفع الصور..." : saving ? "جارٍ الحفظ..." : editingId ? "حفظ تعديلات المشروع" : "حفظ المشروع"}
            </button>
          </div>
        </form>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] p-5">
            <Building2 size={20} className="text-[#071D49]" />
            <h2 className="font-bold">المشروعات المسجلة ({items.length})</h2>
          </div>
          {loading ? <p className="p-8 text-center text-sm text-slate-500">جارٍ تحميل المشروعات...</p> : items.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">لا توجد مشروعات مسجلة حتى الآن.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-right text-sm">
                <thead className="bg-[#FFFFFF] text-slate-600"><tr>
                  <th className="p-4">المشروع</th><th className="p-4">الموقع</th><th className="p-4">السعر الابتدائي</th><th className="p-4">الوحدات</th><th className="p-4">الحالة</th><th className="p-4">الصور</th><th className="p-4">الإجراءات</th>
                </tr></thead>
                <tbody>{items.map((project) => <tr key={project.id} className="border-t border-gray-100 align-middle">
                  <td className="p-4 font-semibold">{project.name}{project.featured && <span className="mr-2 text-xs text-[#071D49]">★ مميز</span>}</td>
                  <td className="p-4">{[project.city, project.area].filter(Boolean).join("، ")}</td>
                  <td className="p-4">{project.startingPrice == null ? "—" : `${Number(project.startingPrice).toLocaleString("en-US")} ${project.currency || "EGP"}`}</td>
                  <td className="p-4">{project._count?.units ?? 0}</td>
                  <td className="p-4"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${project.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : project.status === "ARCHIVED" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>{statusLabel(project.status)}</span></td>
                  <td className="p-4">{Array.isArray(project.images) ? project.images.length : 0}</td>
                  <td className="p-4"><div className="flex items-center gap-2">
                    <button type="button" onClick={() => editProject(project)} disabled={Boolean(busyId)} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4ED] px-3 py-2 font-semibold text-[#071D49] hover:bg-[#EEF2F6] disabled:opacity-50"><Pencil size={14} /> تعديل</button>
                    <button type="button" onClick={() => void deleteProject(project)} disabled={Boolean(busyId)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">{busyId === project.id ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />} حذف</button>
                  </div></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
