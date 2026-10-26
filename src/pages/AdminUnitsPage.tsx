import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Building2, DoorOpen, RefreshCw, Save, ImagePlus, X, FileSpreadsheet, UploadCloud } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const TOKEN_KEY = "basma-admin-token";
type UnitType = "APARTMENT" | "VILLA" | "TOWNHOUSE" | "TWIN_HOUSE" | "DUPLEX" | "PENTHOUSE" | "STUDIO" | "OFFICE" | "RETAIL" | "CLINIC" | "LAND" | "OTHER";
type UnitRecord = { id: string; code?: string | null; title?: string | null; city: string; price: number | string; status?: "AVAILABLE" | "RESERVED" | "SOLD"; available?: boolean };
type UnitForm = { city: string; address: string; description: string; purpose: "sale" | "rent"; type: UnitType; code: string; title: string; bedrooms: string; bathrooms: string; areaSqm: string; price: string; downPayment: string; installmentText: string; finishing: string; available: boolean };
const emptyForm: UnitForm = { city: "", address: "", description: "", purpose: "sale", type: "APARTMENT", code: "", title: "", bedrooms: "", bathrooms: "", areaSqm: "", price: "", downPayment: "", installmentText: "", finishing: "", available: true };

async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 2000;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("تعذر تجهيز الصورة للضغط.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("تعذر ضغط الصورة.")), "image/webp", 0.78));
}

export default function AdminUnitsPage() {
  const navigate = useNavigate();
  const [unitCount, setUnitCount] = useState(0);
  const [units, setUnits] = useState<UnitRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyUnit, setBusyUnit] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState<UnitForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    navigate("/admin/login", { replace: true });
  }, [navigate]);

  const loadUnits = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { logout(); return; }
      const response = await fetch(`${API_BASE}/api/admin/units`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({})) as { items?: unknown[]; message?: string };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر تحميل الوحدات.");
      const loaded = (data.items || []) as UnitRecord[]; setUnits(loaded); setUnitCount(loaded.length);
    } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ أثناء تحميل الوحدات."); }
    finally { setLoading(false); }
  }, [logout]);
  useEffect(() => { void loadUnits(); }, [loadUnits]);

  async function updateUnitStatus(unit: UnitRecord, status: "AVAILABLE" | "RESERVED" | "SOLD") {
    setBusyUnit(unit.id); setError(""); setSuccess("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { logout(); return; }
      const response = await fetch(`${API_BASE}/api/admin/units/${encodeURIComponent(unit.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر تحديث حالة العقار.");
      setSuccess("تم تحديث حالة العقار.");
      await loadUnits();
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر تحديث الحالة."); }
    finally { setBusyUnit(""); }
  }

  async function deleteUnit(unit: UnitRecord) {
    const label = unit.title || unit.code || unit.city || "هذا العقار";
    if (!window.confirm(`هل أنت متأكد من حذف "${label}" نهائيًا؟ لا يمكن التراجع عن الحذف.`)) return;
    setBusyUnit(unit.id); setError(""); setSuccess("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { logout(); return; }
      const response = await fetch(`${API_BASE}/api/admin/units/${encodeURIComponent(unit.id)}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر حذف العقار.");
      setSuccess("تم حذف العقار.");
      await loadUnits();
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر حذف العقار."); }
    finally { setBusyUnit(""); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setUploading(images.length > 0); setError(""); setSuccess("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { logout(); return; }
      const uploadedImages = await Promise.all(images.map(async (file) => {
        const compressed = await compressImage(file);
        const upload = await fetch(`${API_BASE}/api/admin/storage/project-image`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "image/webp" }, body: compressed });
        const result = await upload.json().catch(() => ({})) as { url?: string; message?: string };
        if (!upload.ok || !result.url) throw new Error(result.message || "تعذر رفع إحدى الصور.");
        return result.url;
      }));
      setUploading(false);
      const payload = {
        city: form.city.trim(), address: form.address.trim() || undefined, description: form.description.trim() || undefined, purpose: form.purpose,
        images: uploadedImages,
        type: form.type,
        code: form.code.trim() || undefined,
        title: form.title.trim() || undefined,
        bedrooms: form.bedrooms === "" ? 0 : Number(form.bedrooms),
        bathrooms: form.bathrooms === "" ? 0 : Number(form.bathrooms),
        areaSqm: Number(form.areaSqm),
        price: Number(form.price),
        downPayment: form.downPayment === "" ? undefined : Number(form.downPayment),
        installmentText: form.installmentText.trim() || undefined,
        finishing: form.finishing.trim() || undefined,
        available: form.available,
      };
      const response = await fetch(`${API_BASE}/api/admin/units`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر حفظ الوحدة العقارية.");
      setForm(emptyForm); setImages([]);
      setSuccess("تم حفظ الوحدة العقارية المستقلة بنجاح، وستظهر في صفحة العقارات إذا كانت متاحة للبيع.");
      await loadUnits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء حفظ الوحدة.");
    } finally { setSaving(false); setUploading(false); }
  }

  const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-[#E3E1F0] bg-white px-3 text-sm outline-none transition focus:border-[#6C68A0] focus:ring-2 focus:ring-[#C9C6FF]/50";
  return (
    <main dir="rtl" className="min-h-screen bg-[#F7F7FB] px-4 py-8 text-[#171441] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/admin/dashboard" className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-[#6C68A0] hover:text-[#29245F]"><ArrowRight size={16} /> العودة للوحة التحكم</Link>
            <p className="text-sm font-semibold text-[#6C68A0]">إدارة العقارات</p>
            <h1 className="mt-1 text-3xl font-bold">إضافة وحدة عقارية</h1>
            <p className="mt-2 text-sm text-gray-500">أضف وحدة مستقلة مباشرة إلى صفحة العقارات، من دون ربطها بأي مشروع.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/units/import" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#29245F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#171441]"><FileSpreadsheet size={17} /> استيراد Excel/CSV ورفع الصور</Link>
            <button type="button" onClick={() => void loadUnits()} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#DCD9F0] bg-white px-4 py-2 text-sm font-semibold text-[#29245F] hover:bg-[#F0EFFB] disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> تحديث الوحدات</button>
          </div>
        </header>

        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#DCD9F0] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#F0EFFB] p-3 text-[#29245F]"><UploadCloud size={22} /></div>
            <div>
              <h2 className="font-bold">إضافة عدد كبير من العقارات مع الصور</h2>
              <p className="mt-1 text-sm leading-6 text-gray-500">ارفع ملف Excel أو CSV للبيانات، ثم أضف صور العقارات بصورة منفصلة من صفحة الاستيراد.</p>
            </div>
          </div>
          <Link to="/admin/units/import" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#DCD9F0] px-4 py-2 text-sm font-semibold text-[#29245F] hover:bg-[#F0EFFB]"><FileSpreadsheet size={16} /> فتح الاستيراد</Link>
        </section>

        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E8E7F2] bg-white p-5"><div className="flex items-center justify-between text-sm text-gray-500"><span>الوحدات المسجلة</span><Building2 size={21} className="text-[#6C68A0]" /></div><p className="mt-3 text-3xl font-bold">{unitCount}</p></div>
          <div className="rounded-2xl border border-[#E8E7F2] bg-white p-5"><div className="flex items-center justify-between text-sm text-gray-500"><span>إجمالي الوحدات المسجلة</span><DoorOpen size={21} className="text-[#6C68A0]" /></div><p className="mt-3 text-3xl font-bold">{unitCount}</p></div>
        </section>

        <section className="mb-6 rounded-2xl border border-[#E8E7F2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold">إدارة الوحدات المسجلة</h2><p className="mt-1 text-sm text-gray-500">غيّر حالة الوحدة أو احذفها بعد التأكيد.</p></div>
            <select aria-label="تصفية حسب الحالة" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="min-h-10 rounded-xl border border-[#E3E1F0] bg-white px-3 text-sm">
              <option value="ALL">كل الحالات</option><option value="AVAILABLE">متاح</option><option value="RESERVED">محجوز</option><option value="SOLD">مباع</option>
            </select>
          </div>
          {loading ? <p className="py-5 text-center text-sm text-gray-500">جارٍ تحميل الوحدات...</p> : units.filter(u => statusFilter === "ALL" ? true : (u.status || (u.available === false ? "SOLD" : "AVAILABLE")) === statusFilter).length === 0 ? <p className="py-5 text-center text-sm text-gray-500">لا توجد وحدات في هذه الحالة.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-right text-sm">
              <thead><tr className="border-b border-gray-200 text-gray-500"><th className="p-3">العقار</th><th className="p-3">المدينة</th><th className="p-3">السعر</th><th className="p-3">الحالة</th><th className="p-3">الإجراءات</th></tr></thead>
              <tbody>{units.filter(u => statusFilter === "ALL" ? true : (u.status || (u.available === false ? "SOLD" : "AVAILABLE")) === statusFilter).map(unit => {
                const status = unit.status || (unit.available === false ? "SOLD" : "AVAILABLE");
                return <tr key={unit.id} className="border-b border-gray-100">
                  <td className="p-3 font-semibold">{unit.title || unit.code || "عقار بدون اسم"}</td><td className="p-3">{unit.city}</td><td className="p-3">{Number(unit.price || 0).toLocaleString("en-US")} ج.م</td>
                  <td className="p-3"><select aria-label={`حالة ${unit.title || unit.code || unit.id}`} disabled={busyUnit === unit.id} value={status} onChange={e => void updateUnitStatus(unit, e.target.value as "AVAILABLE" | "RESERVED" | "SOLD")} className="rounded-lg border border-[#E3E1F0] bg-white p-2"><option value="AVAILABLE">متاح</option><option value="RESERVED">محجوز</option><option value="SOLD">مباع</option></select></td>
                  <td className="p-3"><button type="button" disabled={busyUnit === unit.id} onClick={() => void deleteUnit(unit)} className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">{busyUnit === unit.id ? "جارٍ التنفيذ..." : "حذف العقار"}</button></td>
                </tr>;
              })}</tbody>
            </table></div>
          )}
        </section>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E8E7F2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 border-b border-gray-100 pb-4"><h2 className="text-xl font-bold">بيانات الوحدة</h2><p className="mt-1 text-sm text-gray-500">الحقول المعلّمة بنجمة مطلوبة للحفظ.</p></div>
          {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{success}</div>}
          {loading ? <p className="py-8 text-center text-sm text-gray-500">جارٍ تحميل الوحدات...</p> : false ? <div /> : <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm font-semibold">المدينة / المنطقة *<input required value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className={inputClass} placeholder="مثال: القاهرة الجديدة" /></label>
              <label className="text-sm font-semibold sm:col-span-2">العنوان التفصيلي<input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className={inputClass} placeholder="الحي، الشارع، علامة مميزة" /></label>
              <label className="text-sm font-semibold">الغرض *<select value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value as "sale" | "rent" })} className={inputClass}><option value="sale">للبيع</option><option value="rent">للإيجار</option></select></label>
              <label className="text-sm font-semibold">نوع الوحدة *<select required value={form.type} onChange={e => setForm({ ...form, type: e.target.value as UnitType })} className={inputClass}><option value="APARTMENT">شقة</option><option value="VILLA">فيلا</option><option value="TOWNHOUSE">تاون هاوس</option><option value="TWIN_HOUSE">توين هاوس</option><option value="DUPLEX">دوبلكس</option><option value="PENTHOUSE">بنتهاوس</option><option value="STUDIO">استوديو</option><option value="OFFICE">مكتب</option><option value="RETAIL">محل تجاري</option><option value="CLINIC">عيادة</option><option value="LAND">أرض</option><option value="OTHER">أخرى</option></select></label>
              <label className="text-sm font-semibold">اسم الوحدة<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inputClass} placeholder="مثال: شقة بالدور الثالث" /></label>
              <label className="text-sm font-semibold">كود الوحدة<input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className={inputClass} placeholder="اختياري" /></label>
              <label className="text-sm font-semibold">المساحة بالمتر² *<input required type="number" min="0.01" step="0.01" value={form.areaSqm} onChange={e => setForm({ ...form, areaSqm: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">السعر بالجنيه *<input required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">المقدم بالجنيه<input type="number" min="0" step="0.01" value={form.downPayment} onChange={e => setForm({ ...form, downPayment: e.target.value })} className={inputClass} placeholder="اختياري" /></label>
              <label className="text-sm font-semibold">غرف النوم<input type="number" min="0" step="1" value={form.bedrooms} onChange={e => setForm({ ...form, bedrooms: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">الحمامات<input type="number" min="0" step="1" value={form.bathrooms} onChange={e => setForm({ ...form, bathrooms: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">التشطيب<input value={form.finishing} onChange={e => setForm({ ...form, finishing: e.target.value })} className={inputClass} placeholder="مثال: نصف تشطيب" /></label>
              <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">وصف العقار<textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={`${inputClass} py-3`} placeholder="تفاصيل ومميزات الوحدة..." /></label>
              <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">تفاصيل التقسيط<textarea rows={3} value={form.installmentText} onChange={e => setForm({ ...form, installmentText: e.target.value })} className={`${inputClass} py-3`} placeholder="المقدم، مدة التقسيط، الأقساط..." /></label>
              <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-dashed border-[#DCD9F0] p-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><ImagePlus size={18} /> صور الوحدة (اختياري، حتى 10 صور)<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="block max-w-full text-xs" onChange={e => setImages(Array.from(e.target.files || []).slice(0, 10))} /></label>
                <p className="mt-2 text-xs text-gray-500">يتم ضغط الصور إلى WebP قبل الرفع، ورفعها بالتوازي لتقليل وقت الانتظار.</p>
                {images.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{images.map((file, index) => <span key={`${file.name}-${index}`} className="inline-flex items-center gap-2 rounded-lg bg-[#F7F7FB] px-3 py-2 text-xs">{file.name}<button type="button" onClick={() => setImages(current => current.filter((_, i) => i !== index))} aria-label="حذف الصورة"><X size={14}/></button></span>)}</div>}
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={form.available} onChange={e => setForm({ ...form, available: e.target.checked })} className="h-4 w-4 accent-[#29245F]" /> الوحدة متاحة للبيع</label>
            </div>
            <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5"><button type="button" onClick={() => { setForm(emptyForm); setImages([]); setError(""); setSuccess(""); }} className="min-h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-gray-600 hover:bg-gray-50">مسح الحقول</button><button type="submit" disabled={saving || uploading || !form.city.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#29245F] px-6 text-sm font-semibold text-white hover:bg-[#171441] disabled:cursor-not-allowed disabled:opacity-60"><Save size={17} />{uploading ? "جارٍ ضغط ورفع الصور..." : saving ? "جارٍ الحفظ..." : "حفظ الوحدة العقارية"}</button></div>
          </>}
        </form>
      </div>
    </main>
  );
}
