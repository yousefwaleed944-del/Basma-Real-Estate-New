import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Building2, DoorOpen, RefreshCw, Save, ImagePlus, X, FileSpreadsheet, UploadCloud, Pencil, Trash2 } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const TOKEN_KEY = "basma-admin-token";
type UnitType = "APARTMENT" | "VILLA" | "TOWNHOUSE" | "TWIN_HOUSE" | "DUPLEX" | "PENTHOUSE" | "STUDIO" | "OFFICE" | "RETAIL" | "CLINIC" | "LAND" | "OTHER";
type UnitRecord = { id: string; code?: string | null; title?: string | null; city: string; price: number | string; status?: "AVAILABLE" | "RESERVED" | "SOLD"; available?: boolean; projectId?: string | null; address?: string | null; description?: string | null; purpose?: string; rentalType?: string | null; type?: UnitType; bedrooms?: number | null; bathrooms?: number | null; areaSqm?: number | string; downPayment?: number | string | null; installmentText?: string | null; finishing?: string | null; paymentSystem?: string | null; installmentAmount?: number | string | null; installmentDurationMonths?: number | null; maintenanceFee?: number | string | null; garageFee?: number | string | null; deliveryDate?: string | null; contacts?: Array<{name?: string;phone?: string}>; images?: string[] };
type ProjectOption = { id: string; name: string };
type UnitForm = { projectId: string; city: string; address: string; description: string; purpose: "sale" | "rent"; rentalType: "" | "FURNISHED" | "NEW_LAW"; type: UnitType; code: string; title: string; bedrooms: string; bathrooms: string; areaSqm: string; price: string; downPayment: string; installmentText: string; finishing: string; paymentSystem: string; installmentAmount: string; installmentMonths: string; maintenanceFee: string; garageFee: string; deliveryDate: string; contactDetails: string; available: boolean };
const emptyForm: UnitForm = { projectId: "", city: "", address: "", description: "", purpose: "sale", rentalType: "", type: "APARTMENT", code: "", title: "", bedrooms: "", bathrooms: "", areaSqm: "", price: "", downPayment: "", installmentText: "", finishing: "", paymentSystem: "cash", installmentAmount: "", installmentMonths: "", maintenanceFee: "", garageFee: "", deliveryDate: "", contactDetails: "", available: true };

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
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyUnit, setBusyUnit] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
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
  useEffect(() => {
    void loadUnits();
    fetch(`${API_BASE}/api/projects?page=1&limit=100`)
      .then(response => response.ok ? response.json() : Promise.reject(new Error("تعذر تحميل المشروعات")))
      .then(data => setProjects((data.items || []).filter((item: { status?: string }) => item.status === "PUBLISHED").map((item: { id: string; name: string }) => ({ id: item.id, name: item.name }))))
      .catch(() => setProjects([]));
  }, [loadUnits]);

  const visibleUnits = units.filter(u => statusFilter === "ALL" ? true : (u.status || (u.available === false ? "SOLD" : "AVAILABLE")) === statusFilter);
  const allVisibleSelected = visibleUnits.length > 0 && visibleUnits.every(unit => selectedIds.includes(unit.id));

  function toggleUnitSelection(id: string) {
    setSelectedIds(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  }

  function toggleVisibleSelection() {
    setSelectedIds(current => allVisibleSelected
      ? current.filter(id => !visibleUnits.some(unit => unit.id === id))
      : [...new Set([...current, ...visibleUnits.map(unit => unit.id)])]);
  }

  function startEditUnit(unit: UnitRecord) {
    setEditingUnitId(unit.id);
    setImages([]);
    setForm({
      ...emptyForm,
      projectId: unit.projectId || "",
      city: unit.city || "",
      address: unit.address || "",
      description: unit.description || "",
      purpose: String(unit.purpose || "SALE").toLowerCase() === "rent" ? "rent" : "sale",
      rentalType: unit.rentalType === "FURNISHED" || unit.rentalType === "NEW_LAW" ? unit.rentalType : "",
      type: unit.type || "APARTMENT",
      code: unit.code || "",
      title: unit.title || "",
      bedrooms: unit.bedrooms == null ? "" : String(unit.bedrooms),
      bathrooms: unit.bathrooms == null ? "" : String(unit.bathrooms),
      areaSqm: unit.areaSqm == null ? "" : String(unit.areaSqm),
      price: String(unit.price ?? ""),
      downPayment: unit.downPayment == null ? "" : String(unit.downPayment),
      installmentText: unit.installmentText || "",
      finishing: unit.finishing || "",
      paymentSystem: unit.paymentSystem || "cash",
      installmentAmount: unit.installmentAmount == null ? "" : String(unit.installmentAmount),
      installmentMonths: unit.installmentDurationMonths == null ? "" : String(unit.installmentDurationMonths),
      maintenanceFee: unit.maintenanceFee == null ? "" : String(unit.maintenanceFee),
      garageFee: unit.garageFee == null ? "" : String(unit.garageFee),
      deliveryDate: unit.deliveryDate ? String(unit.deliveryDate).slice(0, 10) : "",
      contactDetails: (unit.contacts || []).map(c => [c.name, c.phone].filter(Boolean).join(" | ")).join("\\n"),
      available: unit.available !== false && unit.status !== "SOLD",
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  async function deleteSelectedUnits() {
    if (!selectedIds.length) return;
    if (!window.confirm(`هل أنت متأكد من حذف ${selectedIds.length} وحدة نهائيًا؟ لا يمكن التراجع عن الحذف.`)) return;
    setBusyUnit("bulk"); setError(""); setSuccess("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { logout(); return; }
      const response = await fetch(`${API_BASE}/api/admin/units/bulk-delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await response.json().catch(() => ({})) as { message?: string; deleted?: number };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر حذف الوحدات المحددة.");
      setSelectedIds([]);
      setSuccess(`تم حذف ${data.deleted ?? selectedIds.length} وحدة بنجاح.`);
      await loadUnits();
    } catch (err) { setError(err instanceof Error ? err.message : "حدث خطأ أثناء الحذف الجماعي."); }
    finally { setBusyUnit(""); }
  }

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
      if (form.purpose === "rent" && !form.rentalType) throw new Error("حدد نوع الإيجار: مفروش أو قانون جديد.");
      const uploadedImages = await Promise.all(images.map(async (file) => {
        const compressed = await compressImage(file);
        const upload = await fetch(`${API_BASE}/api/admin/storage/project-image`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "image/webp" }, body: compressed });
        const result = await upload.json().catch(() => ({})) as { url?: string; message?: string };
        if (!upload.ok || !result.url) throw new Error(result.message || "تعذر رفع إحدى الصور.");
        return result.url;
      }));
      setUploading(false);
      const payload = {
        projectId: form.projectId || null,
        city: form.city.trim(), address: form.address.trim() || undefined, description: form.description.trim() || undefined, purpose: form.purpose,
        rentalType: form.purpose === "rent" ? form.rentalType : null,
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
        paymentSystem: form.paymentSystem || undefined,
        installmentAmount: form.installmentAmount === "" ? undefined : Number(form.installmentAmount),
        installmentMonths: form.installmentMonths === "" ? undefined : Number(form.installmentMonths),
        maintenanceFee: form.maintenanceFee === "" ? undefined : Number(form.maintenanceFee),
        garageFee: form.garageFee === "" ? undefined : Number(form.garageFee),
        deliveryDate: form.deliveryDate || undefined,
        contactDetails: form.contactDetails.trim() || undefined,
        available: form.available,
      };
      const response = await fetch(`${API_BASE}/api/admin/units${editingUnitId ? `/${encodeURIComponent(editingUnitId)}` : ""}`, {
        method: editingUnitId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (response.status === 401 || response.status === 403) { logout(); return; }
      if (!response.ok) throw new Error(data.message || "تعذر حفظ الوحدة العقارية.");
      setForm(emptyForm); setImages([]); setEditingUnitId(null);
      setSuccess(editingUnitId ? "تم تحديث بيانات الوحدة بنجاح." : "تم حفظ الوحدة العقارية بنجاح، وستظهر في صفحة العقارات إذا كانت متاحة للعملاء.");
      await loadUnits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء حفظ الوحدة.");
    } finally { setSaving(false); setUploading(false); }
  }

  const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] bg-white px-3 text-sm outline-none transition focus:border-[#52657E] focus:ring-2 focus:ring-[#A6A9AE]/50";
  return (
    <main dir="rtl" className="min-h-screen bg-[#FFFFFF] px-4 py-8 text-[#071D49] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/admin/dashboard" className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-[#52657E] hover:text-[#071D49]"><ArrowRight size={16} /> العودة للوحة التحكم</Link>
            <p className="text-sm font-semibold text-[#52657E]">إدارة العقارات</p>
            <h1 className="mt-1 text-3xl font-bold">إضافة وحدة عقارية</h1>
            <p className="mt-2 text-sm text-gray-500">أضف وحدة عقارية مستقلة أو اربطها بأحد المشروعات المنشورة.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/units/import" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#071D49] px-4 py-2 text-sm font-semibold text-white hover:bg-[#071D49]"><FileSpreadsheet size={17} /> استيراد Excel/CSV ورفع الصور</Link>
            <button type="button" onClick={() => void loadUnits()} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#DCE4ED] bg-white px-4 py-2 text-sm font-semibold text-[#071D49] hover:bg-[#EEF2F6] disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> تحديث الوحدات</button>
          </div>
        </header>

        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#DCE4ED] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#EEF2F6] p-3 text-[#071D49]"><UploadCloud size={22} /></div>
            <div>
              <h2 className="font-bold">إضافة عدد كبير من العقارات مع الصور</h2>
              <p className="mt-1 text-sm leading-6 text-gray-500">ارفع ملف Excel أو CSV للبيانات، ثم أضف صور العقارات بصورة منفصلة من صفحة الاستيراد.</p>
            </div>
          </div>
          <Link to="/admin/units/import" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#DCE4ED] px-4 py-2 text-sm font-semibold text-[#071D49] hover:bg-[#EEF2F6]"><FileSpreadsheet size={16} /> فتح الاستيراد</Link>
        </section>

        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5"><div className="flex items-center justify-between text-sm text-gray-500"><span>الوحدات المسجلة</span><Building2 size={21} className="text-[#52657E]" /></div><p className="mt-3 text-3xl font-bold">{unitCount}</p></div>
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5"><div className="flex items-center justify-between text-sm text-gray-500"><span>إجمالي الوحدات المسجلة</span><DoorOpen size={21} className="text-[#52657E]" /></div><p className="mt-3 text-3xl font-bold">{unitCount}</p></div>
        </section>

        <section className="mb-6 rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold">إدارة الوحدات المسجلة</h2><p className="mt-1 text-sm text-gray-500">عدّل بيانات الوحدة، أو حدّد عدة وحدات لحذفها دفعة واحدة.</p></div>
            <select aria-label="تصفية حسب الحالة" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="min-h-10 rounded-xl border border-[#DCE4ED] bg-white px-3 text-sm">
              <option value="ALL">كل الحالات</option><option value="AVAILABLE">متاح</option><option value="RESERVED">محجوز</option><option value="SOLD">مباع</option>
            </select>
          </div>
          {loading ? <p className="py-5 text-center text-sm text-gray-500">جارٍ تحميل الوحدات...</p> : units.filter(u => statusFilter === "ALL" ? true : (u.status || (u.available === false ? "SOLD" : "AVAILABLE")) === statusFilter).length === 0 ? <p className="py-5 text-center text-sm text-gray-500">لا توجد وحدات في هذه الحالة.</p> : (
            <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={allVisibleSelected} onChange={toggleVisibleSelection} /> تحديد كل الوحدات الظاهرة ({visibleUnits.length})</label>
              <button type="button" onClick={() => void deleteSelectedUnits()} disabled={!selectedIds.length || busyUnit === "bulk"} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"><Trash2 size={16}/>{busyUnit === "bulk" ? "جارٍ الحذف..." : `حذف المحدد (${selectedIds.length})`}</button>
            </div>
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-right text-sm">
              <thead><tr className="border-b border-gray-200 text-gray-500"><th className="p-3">تحديد</th><th className="p-3">العقار</th><th className="p-3">المدينة</th><th className="p-3">السعر</th><th className="p-3">الحالة</th><th className="p-3">الإجراءات</th></tr></thead>
              <tbody>{units.filter(u => statusFilter === "ALL" ? true : (u.status || (u.available === false ? "SOLD" : "AVAILABLE")) === statusFilter).map(unit => {
                const status = unit.status || (unit.available === false ? "SOLD" : "AVAILABLE");
                return <tr key={unit.id} className="border-b border-gray-100">
                  <td className="p-3"><input aria-label={`تحديد ${unit.title || unit.code || unit.id}`} type="checkbox" checked={selectedIds.includes(unit.id)} onChange={() => toggleUnitSelection(unit.id)} /></td>
                  <td className="p-3 font-semibold">{unit.title || unit.code || "عقار بدون اسم"}</td><td className="p-3">{unit.city}</td><td className="p-3">{Number(unit.price || 0).toLocaleString("en-US")} ج.م</td>
                  <td className="p-3"><select aria-label={`حالة ${unit.title || unit.code || unit.id}`} disabled={busyUnit === unit.id} value={status} onChange={e => void updateUnitStatus(unit, e.target.value as "AVAILABLE" | "RESERVED" | "SOLD")} className="rounded-lg border border-[#DCE4ED] bg-white p-2"><option value="AVAILABLE">متاح</option><option value="RESERVED">محجوز</option><option value="SOLD">مباع</option></select></td>
                  <td className="p-3"><div className="flex gap-2"><button type="button" disabled={!!busyUnit} onClick={() => startEditUnit(unit)} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4ED] px-3 py-2 font-semibold text-[#071D49] hover:bg-[#EEF2F6]"><Pencil size={14}/> تعديل</button><button type="button" disabled={!!busyUnit} onClick={() => void deleteUnit(unit)} className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">{busyUnit === unit.id ? "جارٍ التنفيذ..." : "حذف"}</button></div></td>
                </tr>;
              })}</tbody>
            </table></div>
            </>
          )}
        </section>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 border-b border-gray-100 pb-4"><h2 className="text-xl font-bold">{editingUnitId ? "تعديل بيانات الوحدة" : "بيانات الوحدة"}</h2><p className="mt-1 text-sm text-gray-500">الحقول المعلّمة بنجمة مطلوبة للحفظ.</p></div>
          {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{success}</div>}
          {loading ? <p className="py-8 text-center text-sm text-gray-500">جارٍ تحميل الوحدات...</p> : false ? <div /> : <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm font-semibold">المشروع (اختياري)<select value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} className={inputClass}><option value="">وحدة مستقلة — بدون مشروع</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
              <label className="text-sm font-semibold">المدينة / المنطقة *<input required value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className={inputClass} placeholder="مثال: القاهرة الجديدة" /></label>
              <label className="text-sm font-semibold sm:col-span-2">العنوان التفصيلي<input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className={inputClass} placeholder="الحي، الشارع، علامة مميزة" /></label>
              <label className="text-sm font-semibold">الغرض *<select value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value as "sale" | "rent", rentalType: e.target.value === "sale" ? "" : form.rentalType })} className={inputClass}><option value="sale">للبيع</option><option value="rent">للإيجار</option></select></label>
              {form.purpose === "rent" && <label className="text-sm font-semibold">نوع الإيجار *<select required value={form.rentalType} onChange={e => setForm({ ...form, rentalType: e.target.value as UnitForm["rentalType"] })} className={inputClass}><option value="">اختر نوع الإيجار</option><option value="FURNISHED">إيجار مفروش</option><option value="NEW_LAW">إيجار قانون جديد</option></select></label>}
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
              <label className="text-sm font-semibold">نظام الدفع<select value={form.paymentSystem} onChange={e => setForm({ ...form, paymentSystem: e.target.value })} className={inputClass}><option value="cash">كاش</option><option value="installments">تقسيط</option><option value="cash-or-installments">كاش أو تقسيط</option></select></label>
              <label className="text-sm font-semibold">قيمة القسط بالجنيه<input type="number" min="0" step="0.01" value={form.installmentAmount} onChange={e => setForm({ ...form, installmentAmount: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">مدة التقسيط بالشهور<input type="number" min="0" step="1" value={form.installmentMonths} onChange={e => setForm({ ...form, installmentMonths: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">مصاريف الصيانة بالجنيه<input type="number" min="0" step="0.01" value={form.maintenanceFee} onChange={e => setForm({ ...form, maintenanceFee: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">مصاريف الجراج بالجنيه<input type="number" min="0" step="0.01" value={form.garageFee} onChange={e => setForm({ ...form, garageFee: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold">موعد التسليم<input type="date" value={form.deliveryDate} onChange={e => setForm({ ...form, deliveryDate: e.target.value })} className={inputClass} /></label>
              <label className="text-sm font-semibold sm:col-span-2 lg:col-span-3">أرقام التواصل الخاصة بالعقار<textarea rows={3} value={form.contactDetails} onChange={e => setForm({ ...form, contactDetails: e.target.value })} className={`${inputClass} py-3`} placeholder="اسم الموظف | رقم الهاتف — كل جهة اتصال في سطر" /></label>
              <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-dashed border-[#DCE4ED] p-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><ImagePlus size={18} /> صور الوحدة (اختياري، حتى 10 صور)<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="block max-w-full text-xs" onChange={e => setImages(Array.from(e.target.files || []).slice(0, 10))} /></label>
                <p className="mt-2 text-xs text-gray-500">يتم ضغط الصور إلى WebP قبل الرفع، ورفعها بالتوازي لتقليل وقت الانتظار.</p>
                {images.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{images.map((file, index) => <span key={`${file.name}-${index}`} className="inline-flex items-center gap-2 rounded-lg bg-[#FFFFFF] px-3 py-2 text-xs">{file.name}<button type="button" onClick={() => setImages(current => current.filter((_, i) => i !== index))} aria-label="حذف الصورة"><X size={14}/></button></span>)}</div>}
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={form.available} onChange={e => setForm({ ...form, available: e.target.checked })} className="h-4 w-4 accent-[#071D49]" /> الوحدة متاحة للعملاء</label>
            </div>
            <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5"><button type="button" onClick={() => { setForm(emptyForm); setImages([]); setEditingUnitId(null); setError(""); setSuccess(""); }} className="min-h-11 rounded-xl border border-gray-200 px-5 text-sm font-semibold text-gray-600 hover:bg-gray-50">مسح الحقول</button><button type="submit" disabled={saving || uploading || !form.city.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#071D49] px-6 text-sm font-semibold text-white hover:bg-[#071D49] disabled:cursor-not-allowed disabled:opacity-60"><Save size={17} />{uploading ? "جارٍ ضغط ورفع الصور..." : saving ? "جارٍ الحفظ..." : editingUnitId ? "حفظ التعديلات" : "حفظ الوحدة العقارية"}</button></div>
          </>}
        </form>
      </div>
    </main>
  );
}
