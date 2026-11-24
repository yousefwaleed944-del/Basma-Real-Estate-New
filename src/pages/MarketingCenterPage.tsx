import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Activity, Archive, CalendarDays, CircleHelp, FileImage, Megaphone, Plus, RefreshCw, Search, Target, Trash2, Wallet, X } from "lucide-react";
import { marketingRequest, type MarketingResource } from "../lib/marketingApi";

type Item = { id: string; [key: string]: unknown };
type ListResponse = { items: Item[]; pagination?: { total: number; page: number; totalPages: number } };
type Field = { name: string; label: string; kind?: "textarea" | "select" | "date" | "number" | "list" | "boolean"; options?: string[]; required?: boolean; hint?: string };
type Section = { key: MarketingResource; title: string; description: string; icon: typeof Megaphone; fields: Field[]; heading: (item: Item) => string; sub: (item: Item) => string };

const sections: Section[] = [
  { key: "campaigns", title: "الحملات التسويقية", description: "خطط الحملات والميزانيات وقنوات الوصول", icon: Megaphone, fields: [
    { name: "name", label: "اسم الحملة", required: true }, { name: "objective", label: "الهدف" }, { name: "description", label: "وصف الحملة", kind: "textarea" }, { name: "channels", label: "القنوات (افصل بينها بفاصلة)", kind: "list", hint: "FACEBOOK, INSTAGRAM, GOOGLE" }, { name: "budget", label: "الميزانية", kind: "number" }, { name: "currency", label: "العملة" }, { name: "startDate", label: "تاريخ البداية", kind: "date" }, { name: "endDate", label: "تاريخ النهاية", kind: "date" }, { name: "status", label: "الحالة", kind: "select", options: ["PLANNED", "ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"] }, { name: "utmSource", label: "UTM Source" }, { name: "utmMedium", label: "UTM Medium" }, { name: "utmCampaign", label: "UTM Campaign" }
  ], heading: x => String(x.name || "حملة بدون اسم"), sub: x => `${x.status || "PLANNED"} · ${x.budget ?? "بدون ميزانية"} ${x.currency || ""}` },
  { key: "contents", title: "المحتوى التسويقي", description: "منشورات وقصص وفيديوهات ومحتوى الحملات", icon: Archive, fields: [
    { name: "title", label: "عنوان المحتوى", required: true }, { name: "contentType", label: "نوع المحتوى", kind: "select", options: ["POST", "STORY", "REEL", "AD", "EMAIL", "WHATSAPP", "LANDING_PAGE", "OTHER"] }, { name: "platform", label: "المنصة", kind: "select", options: ["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "GOOGLE", "WHATSAPP", "WEBSITE", "OTHER"] }, { name: "bodyAr", label: "النص العربي", kind: "textarea" }, { name: "bodyEn", label: "النص الإنجليزي", kind: "textarea" }, { name: "callToAction", label: "دعوة لاتخاذ إجراء" }, { name: "hashtags", label: "الهاشتاجات (بفاصلة)", kind: "list" }, { name: "targetAudience", label: "الجمهور المستهدف" }, { name: "status", label: "الحالة", kind: "select", options: ["DRAFT", "READY", "SCHEDULED", "PUBLISHED", "ARCHIVED"] }, { name: "scheduledAt", label: "موعد النشر", kind: "date" }, { name: "campaignId", label: "معرّف الحملة (اختياري)" }, { name: "projectId", label: "معرّف المشروع (اختياري)" }, { name: "unitId", label: "معرّف الوحدة (اختياري)" }
  ], heading: x => String(x.title || "محتوى بدون عنوان"), sub: x => `${x.platform || "OTHER"} · ${x.status || "DRAFT"}` },
  { key: "assets", title: "مكتبة الصور والملفات", description: "روابط الصور والفيديوهات والمواد الإعلانية", icon: FileImage, fields: [
    { name: "title", label: "اسم الملف", required: true }, { name: "fileUrl", label: "رابط الملف", required: true }, { name: "mediaType", label: "نوع الوسيط", required: true }, { name: "altText", label: "وصف الصورة" }, { name: "tags", label: "وسوم (بفاصلة)", kind: "list" }, { name: "notes", label: "ملاحظات", kind: "textarea" }
  ], heading: x => String(x.title || "ملف بدون اسم"), sub: x => String(x.mediaType || "ملف") },
  { key: "audiences", title: "الجمهور المستهدف", description: "شرائح العملاء واهتماماتهم ومناطقهم", icon: Target, fields: [
    { name: "name", label: "اسم الشريحة", required: true }, { name: "description", label: "وصف الشريحة", kind: "textarea" }, { name: "ageMin", label: "العمر من", kind: "number" }, { name: "ageMax", label: "العمر إلى", kind: "number" }, { name: "locations", label: "المناطق (بفاصلة)", kind: "list" }, { name: "interests", label: "الاهتمامات (بفاصلة)", kind: "list" }, { name: "behaviors", label: "السلوكيات (بفاصلة)", kind: "list" }, { name: "painPoints", label: "التحديات (بفاصلة)", kind: "list" }, { name: "goals", label: "الأهداف (بفاصلة)", kind: "list" }, { name: "platforms", label: "المنصات (بفاصلة)", kind: "list" }, { name: "isActive", label: "الشريحة نشطة؟", kind: "boolean" }
  ], heading: x => String(x.name || "شريحة بدون اسم"), sub: x => `${x.ageMin ?? "—"}–${x.ageMax ?? "—"} سنة · ${x.isActive === false ? "غير نشطة" : "نشطة"}` },
  { key: "offers", title: "العروض والخصومات", description: "عروض الوحدات والمشروعات وخطط السداد", icon: Wallet, fields: [
    { name: "title", label: "عنوان العرض", required: true }, { name: "descriptionAr", label: "الوصف العربي", kind: "textarea" }, { name: "descriptionEn", label: "الوصف الإنجليزي", kind: "textarea" }, { name: "projectId", label: "معرّف المشروع (اختياري)" }, { name: "unitId", label: "معرّف الوحدة (اختياري)" }, { name: "price", label: "السعر الحالي", kind: "number" }, { name: "oldPrice", label: "السعر قبل الخصم", kind: "number" }, { name: "discountPercent", label: "نسبة الخصم", kind: "number" }, { name: "paymentPlan", label: "خطة السداد", kind: "textarea" }, { name: "validFrom", label: "صالح من", kind: "date" }, { name: "validUntil", label: "صالح حتى", kind: "date" }, { name: "status", label: "الحالة", kind: "select", options: ["DRAFT", "ACTIVE", "EXPIRED", "ARCHIVED"] }, { name: "campaignId", label: "معرّف الحملة (اختياري)" }
  ], heading: x => String(x.title || "عرض بدون عنوان"), sub: x => `${x.status || "DRAFT"} · ${x.price ?? "السعر غير محدد"}` },
  { key: "faqs", title: "الأسئلة الشائعة", description: "إجابات موحدة لفريق التسويق والعملاء", icon: CircleHelp, fields: [
    { name: "questionAr", label: "السؤال بالعربية", required: true }, { name: "questionEn", label: "السؤال بالإنجليزية" }, { name: "answerAr", label: "الإجابة بالعربية", kind: "textarea", required: true }, { name: "answerEn", label: "الإجابة بالإنجليزية", kind: "textarea" }, { name: "category", label: "التصنيف" }, { name: "projectId", label: "معرّف المشروع (اختياري)" }, { name: "sortOrder", label: "ترتيب العرض", kind: "number" }, { name: "isActive", label: "نشط؟", kind: "boolean" }
  ], heading: x => String(x.questionAr || "سؤال بدون عنوان"), sub: x => `${x.category || "عام"} · ${x.isActive === false ? "غير نشط" : "نشط"}` }
];

const emptyValues = (section: Section) => Object.fromEntries(section.fields.map(f => [f.name, f.kind === "boolean" ? "true" : ""]));
function toPayload(section: Section, values: Record<string, string>) {
  const payload: Record<string, unknown> = {};
  for (const field of section.fields) {
    const raw = values[field.name] ?? "";
    if (raw === "") continue;
    if (field.kind === "list") payload[field.name] = raw.split(",").map(v => v.trim()).filter(Boolean);
    else if (field.kind === "number") payload[field.name] = Number(raw);
    else if (field.kind === "boolean") payload[field.name] = raw === "true";
    else if (field.kind === "date") payload[field.name] = new Date(raw).toISOString();
    else payload[field.name] = raw;
  }
  return payload;
}

export default function MarketingCenterPage() {
  const [active, setActive] = useState<MarketingResource>("campaigns");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const section = useMemo(() => sections.find(s => s.key === active)!, [active]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({ page: "1", pageSize: "50" });
      if (search.trim()) query.set("search", search.trim());
      const result = await marketingRequest<ListResponse>(`/api/admin/marketing/${active}?${query}`);
      setItems(result.items || []);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل البيانات."); setItems([]); }
    finally { setLoading(false); }
  }, [active, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setValues(emptyValues(section)); setShowForm(false); }, [section]);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      await marketingRequest(`/api/admin/marketing/${active}`, { method: "POST", body: JSON.stringify(toPayload(section, values)) });
      setNotice("تمت الإضافة بنجاح."); setShowForm(false); setValues(emptyValues(section)); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذرت إضافة العنصر."); }
    finally { setSaving(false); }
  }

  async function deleteItem(item: Item) {
    if (!window.confirm("هل أنت متأكد من حذف هذا العنصر؟")) return;
    setError(""); setNotice("");
    try { await marketingRequest(`/api/admin/marketing/${active}/${encodeURIComponent(item.id)}`, { method: "DELETE" }); setNotice("تم الحذف بنجاح."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر الحذف."); }
  }

  const activeCount = items.length;
  return <div dir="rtl" className="min-h-screen bg-[#F7F7FB] p-4 text-[#171441] sm:p-6 lg:p-8">
    <div className="mx-auto max-w-7xl">
      <header className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#171441] via-[#29245F] to-[#5147A3] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div><p className="text-xs font-bold tracking-[.2em] text-[#C9C6FF]">BASMA FUTURE · MARKETING HUB</p><h1 className="mt-2 text-3xl font-black">مركز التسويق</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-white/80">مساحة موحدة لإدارة الحملات والمحتوى والجمهور والعروض والمواد التسويقية والأسئلة الشائعة.</p></div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3"><div className="flex items-center gap-2 text-sm text-white/75"><Activity size={16}/> عناصر القسم الحالي</div><div className="mt-1 text-3xl font-black tabular-nums">{activeCount}</div></div>
        </div>
      </header>

      <nav className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {sections.map(s => { const Icon = s.icon; const selected = active === s.key; return <button key={s.key} onClick={() => setActive(s.key)} className={`rounded-2xl border p-4 text-right transition ${selected ? "border-[#5147A3] bg-[#29245F] text-white shadow-md" : "border-[#E7E4F3] bg-white text-[#39345F] hover:border-[#B9B3E8] hover:bg-[#F2F0FF]"}`}><Icon size={20} className={selected ? "text-[#C9C6FF]" : "text-[#6258B1]"}/><span className="mt-3 block text-sm font-extrabold leading-5">{s.title}</span></button>; })}
      </nav>

      <section className="mt-6 rounded-3xl border border-[#E7E4F3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-black">{section.title}</h2><p className="mt-1 text-sm text-[#77738D]">{section.description}</p></div><div className="flex flex-wrap gap-2"><label className="flex items-center gap-2 rounded-xl border border-[#E7E4F3] px-3"><Search size={17} className="text-[#77738D]"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." className="w-36 bg-transparent py-2.5 text-sm outline-none sm:w-52"/></label><button onClick={() => void load()} className="rounded-xl border border-[#E7E4F3] p-2.5 text-[#5147A3] hover:bg-[#F7F6FC]" title="تحديث"><RefreshCw size={18}/></button><button onClick={() => { setValues(emptyValues(section)); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-[#29245F] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#40398B]"><Plus size={17}/> إضافة جديد</button></div></div>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {notice && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

        {showForm && <form onSubmit={createItem} className="mt-5 rounded-2xl border border-[#DCD8F0] bg-[#FAF9FF] p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><h3 className="font-black">إضافة {section.title}</h3><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-1 text-[#77738D] hover:bg-white"><X size={19}/></button></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.fields.map(field => <label key={field.name} className={field.kind === "textarea" ? "sm:col-span-2" : ""}><span className="mb-1.5 block text-xs font-bold text-[#514D68]">{field.label}{field.required ? " *" : ""}</span>{field.kind === "textarea" ? <textarea required={field.required} value={values[field.name] || ""} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} rows={3} className="w-full rounded-xl border border-[#E1DEEF] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7168C4]"/> : field.kind === "select" ? <select required={field.required} value={values[field.name] || ""} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} className="w-full rounded-xl border border-[#E1DEEF] bg-white px-3 py-2.5 text-sm outline-none"><option value="">اختر...</option>{field.options?.map(o => <option key={o} value={o}>{o}</option>)}</select> : field.kind === "boolean" ? <select value={values[field.name] ?? "true"} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} className="w-full rounded-xl border border-[#E1DEEF] bg-white px-3 py-2.5 text-sm"><option value="true">نعم</option><option value="false">لا</option></select> : <input required={field.required} type={field.kind === "date" ? "datetime-local" : field.kind === "number" ? "number" : "text"} step={field.kind === "number" ? "any" : undefined} value={values[field.name] || ""} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} placeholder={field.hint} className="w-full rounded-xl border border-[#E1DEEF] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7168C4]"/>}</label>)}</div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#E1DEEF] px-4 py-2.5 text-sm font-bold">إلغاء</button><button disabled={saving} className="rounded-xl bg-[#29245F] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? "جارٍ الحفظ..." : "حفظ البيانات"}</button></div></form>}

        {loading ? <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-[#77738D]"><RefreshCw size={18} className="animate-spin"/> جارٍ تحميل البيانات...</div> : items.length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map(item => <article key={item.id} className="flex min-w-0 items-start justify-between gap-3 rounded-2xl border border-[#ECEAF4] bg-white p-4 transition hover:border-[#C9C4E8] hover:shadow-sm"><div className="min-w-0"><h3 className="break-words font-extrabold text-[#29245F]">{section.heading(item)}</h3><p className="mt-2 break-words text-xs leading-5 text-[#77738D]">{section.sub(item)}</p><p className="mt-2 truncate text-[10px] text-[#A09CB3]" title={item.id}>ID: {item.id}</p></div><button onClick={() => void deleteItem(item)} title="حذف" className="shrink-0 rounded-lg p-2 text-[#A44B61] hover:bg-red-50"><Trash2 size={17}/></button></article>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-[#DCD8EF] bg-[#FAF9FF] px-5 py-12 text-center"><CalendarDays size={28} className="mx-auto text-[#8D85CC]"/><p className="mt-3 font-bold text-[#39345F]">لا توجد بيانات في هذا القسم حتى الآن</p><p className="mt-1 text-sm text-[#85819A]">ابدأ بإضافة أول عنصر، وسيظهر هنا بعد حفظه.</p></div>}
      </section>
      <p className="mt-5 text-center text-xs text-[#9692A8]">بصمة مستقبل · استثمر اليوم، وابنِ قيمة الغد</p>
    </div>
  </div>;
}
