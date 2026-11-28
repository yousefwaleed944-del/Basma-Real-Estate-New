import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw, Phone, ClipboardList } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";
type Inquiry = { id: string; name: string; phone: string; email?: string | null; intent: string; propertyType: string; preferredArea: string; budgetMin?: string | null; budgetMax?: string | null; areaMin?: string | null; areaMax?: string | null; bedrooms?: number | null; payment?: string | null; notes?: string | null; status: "NEW" | "CONTACTED" | "QUALIFIED" | "CLOSED"; source?: string | null; campaign?: string | null; landingPage?: string | null; utmSource?: string | null; utmMedium?: string | null; utmCampaign?: string | null; createdAt: string };
const token = () => localStorage.getItem("basma-admin-token") || "";

export default function AdminInquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");
  const [savingId, setSavingId] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const query = status === "all" ? "" : `?status=${encodeURIComponent(status)}`;
      const response = await fetch(`${API_BASE}/api/admin/inquiries${query}`, { headers: { Authorization: `Bearer ${token()}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "تعذر تحميل طلبات العملاء.");
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر الاتصال بالخادم."); }
    finally { setLoading(false); }
  }, [status]);
  useEffect(() => { void load(); }, [load]);
  async function updateStatus(id: string, nextStatus: Inquiry["status"]) {
    setSavingId(id); setError("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/inquiries/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` }, body: JSON.stringify({ status: nextStatus }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "تعذر تحديث حالة الطلب.");
      setItems((current) => current.map((item) => item.id === id ? { ...item, status: nextStatus } : item).filter((item) => status === "all" || item.status === status));
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الطلب."); }
    finally { setSavingId(""); }
  }
  return <div dir="rtl" className="min-h-screen bg-[#FFFFFF] text-[#071D49]"><Navbar/><main className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><Link to="/admin" className="inline-flex items-center gap-2 text-sm text-[#52657E] hover:underline"><ArrowRight size={16}/> لوحة الإدارة</Link><h1 className="mt-4 text-3xl font-bold">طلبات العملاء العقارية</h1><p className="mt-2 text-sm text-slate-500">طلبات صفحة «اطلب عقارك» المحفوظة في قاعدة البيانات.</p></div><button type="button" onClick={() => void load()} className="inline-flex min-h-11 items-center gap-2 border border-[#D8D5F0] bg-white px-4 text-sm font-bold hover:bg-[#F1F0FF]"><RefreshCw size={16}/> تحديث</button></div><div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-white p-4"><div className="flex items-center gap-2 text-sm font-bold"><ClipboardList size={18}/> عدد الطلبات: {items.length}</div><label className="flex items-center gap-3 text-sm">تصفية الحالة<select value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-10 border border-slate-200 bg-white px-3"><option value="all">كل الحالات</option><option value="NEW">جديد</option><option value="CONTACTED">تم التواصل</option><option value="QUALIFIED">عميل مهتم</option><option value="CLOSED">مغلق</option></select></label></div>{error && <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}<div className="mt-5 overflow-x-auto rounded-xl border border-[#E5EAF0] bg-white">{loading ? <p className="p-10 text-center">جارٍ تحميل الطلبات...</p> : items.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">لا توجد طلبات في هذه الحالة حتى الآن.</p> : <table className="w-full min-w-[1100px] text-right text-sm"><thead className="bg-[#FFFFFF] text-slate-500"><tr>{["العميل","الاحتياج","الميزانية والمساحة","مصدر العميل","ملاحظات","تاريخ الطلب","الحالة"].map((label) => <th key={label} className="px-4 py-4 font-semibold">{label}</th>)}</tr></thead><tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100 align-top"><td className="px-4 py-4"><p className="font-bold">{item.name}</p><a href={`tel:${item.phone}`} className="mt-2 inline-flex items-center gap-1 text-[#071D49] hover:underline"><Phone size={14}/>{item.phone}</a>{item.email && <p className="mt-1 text-xs text-slate-500">{item.email}</p>}</td><td className="px-4 py-4"><p>{item.intent === "buy" ? "شراء" : item.intent === "rent" ? "إيجار" : "استثمار"} · {item.propertyType}</p><p className="mt-1 text-slate-500">{item.preferredArea}</p><p className="mt-1 text-xs text-slate-500">{item.bedrooms ? `${item.bedrooms} غرف` : "عدد الغرف غير محدد"} · {item.payment || "سداد مرن"}</p></td><td className="px-4 py-4"><p>{item.budgetMax ? `حتى ${Number(item.budgetMax).toLocaleString("ar-EG")} جنيه` : "ميزانية مرنة"}</p><p className="mt-1 text-slate-500">{item.areaMin || "—"} إلى {item.areaMax || "—"} م²</p></td><td className="px-4 py-4"><p className="font-semibold">{item.source === "campaign" ? "حملة تسويقية" : item.source === "referral" ? "إحالة من موقع" : item.source || "الموقع"}</p>{item.campaign && <p className="mt-1 text-xs text-slate-500">{item.campaign}</p>}{item.utmMedium && <p className="mt-1 text-xs text-slate-500">{item.utmMedium}</p>}</td><td className="max-w-xs whitespace-pre-wrap px-4 py-4 text-slate-600">{item.notes || "—"}</td><td className="px-4 py-4 text-slate-500">{new Date(item.createdAt).toLocaleString("ar-EG")}</td><td className="px-4 py-4"><select aria-label={`حالة طلب ${item.name}`} disabled={savingId === item.id} value={item.status} onChange={(e) => void updateStatus(item.id, e.target.value as Inquiry["status"])} className="min-h-10 border border-slate-200 bg-white px-2"><option value="NEW">جديد</option><option value="CONTACTED">تم التواصل</option><option value="QUALIFIED">عميل مهتم</option><option value="CLOSED">مغلق</option></select>{savingId === item.id && <p className="mt-1 text-xs text-slate-400">جارٍ الحفظ...</p>}</td></tr>)}</tbody></table>}</div></main><Footer/></div>;
}
