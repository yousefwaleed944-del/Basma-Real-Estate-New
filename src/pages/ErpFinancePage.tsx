import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownUp, BookOpen, CalendarDays, Plus, RefreshCw } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
type AccountType = "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
type Account = { id: string; code: string; nameAr: string; nameEn: string | null; accountType: AccountType; normalBalance: "DEBIT" | "CREDIT"; parentId: string | null; parent?: { id: string; code: string; nameAr: string } | null; isPosting: boolean; isActive: boolean; _count?: { children: number } };
type Period = { id: string; periodNumber: number; name: string; startDate: string; endDate: string; status: "OPEN" | "CLOSED" };
type FiscalYear = { id: string; name: string; startDate: string; endDate: string; status: "OPEN" | "CLOSED"; periods: Period[] };
type Overview = { accounts: number; fiscalYears: number; openPeriods: number };
const typeLabels: Record<AccountType, string> = { ASSET: "الأصول", LIABILITY: "الخصوم", EQUITY: "حقوق الملكية", REVENUE: "الإيرادات", EXPENSE: "المصروفات" };
const typeDefaults: Record<AccountType, "DEBIT" | "CREDIT"> = { ASSET: "DEBIT", LIABILITY: "CREDIT", EQUITY: "CREDIT", REVENUE: "CREDIT", EXPENSE: "DEBIT" };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}/api/erp/accounting${path}`, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "تعذر تنفيذ الطلب.");
  return data as T;
}
const dateLabel = (value: string) => new Date(value).toLocaleDateString("ar-EG");

export default function ErpFinancePage() {
  const [tab, setTab] = useState<"accounts" | "periods">("accounts");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [overview, setOverview] = useState<Overview>({ accounts: 0, fiscalYears: 0, openPeriods: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [showYearForm, setShowYearForm] = useState(false);
  const [accountForm, setAccountForm] = useState({ code: "", nameAr: "", nameEn: "", accountType: "ASSET" as AccountType, normalBalance: "DEBIT" as "DEBIT" | "CREDIT", parentId: "", isPosting: true });
  const [yearForm, setYearForm] = useState({ name: "2027", startDate: "2027-01-01", endDate: "2027-12-31" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [a, y, o] = await Promise.all([
        request<{ items: Account[] }>("/accounts"), request<{ items: FiscalYear[] }>("/fiscal-years"), request<Overview>("/overview")
      ]);
      setAccounts(a.items); setYears(y.items); setOverview(o);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل البيانات."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const accountOptions = useMemo(() => accounts.filter(x => !x.isPosting && x.isActive), [accounts]);
  async function submitAccount(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await request("/accounts", { method: "POST", body: JSON.stringify(accountForm) });
      setNotice("تم إنشاء الحساب بنجاح."); setShowAccountForm(false);
      setAccountForm({ code: "", nameAr: "", nameEn: "", accountType: "ASSET", normalBalance: "DEBIT", parentId: "", isPosting: true });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إنشاء الحساب."); }
    finally { setBusy(false); }
  }
  async function submitYear(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<{ item: FiscalYear }>("/fiscal-years", { method: "POST", body: JSON.stringify(yearForm) });
      setNotice(`تم إنشاء السنة المالية وإنشاء ${result.item.periods.length} فترة شهرية.`); setShowYearForm(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إنشاء السنة المالية."); }
    finally { setBusy(false); }
  }
  async function changePeriod(id: string, status: "OPEN" | "CLOSED") {
    setBusy(true); setError(""); setNotice("");
    try { await request(`/periods/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("تم تحديث حالة الفترة."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الفترة."); }
    finally { setBusy(false); }
  }
  async function changeYear(id: string, status: "OPEN" | "CLOSED") {
    if (status === "CLOSED" && !window.confirm("إغلاق السنة سيغلق جميع فتراتها. هل تريد المتابعة؟")) return;
    setBusy(true); setError(""); setNotice("");
    try { await request(`/fiscal-years/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("تم تحديث السنة المالية."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث السنة."); }
    finally { setBusy(false); }
  }

  return <main dir="rtl" className="min-h-screen bg-[#F7F8FA] px-4 py-6 text-[#071D49] sm:px-6 lg:px-10">
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#071D49] p-6 text-white sm:p-8">
        <div><p className="text-xs font-bold tracking-widest text-[#A6A9AE]">BASMA FUTURE · ERP FINANCE</p><h1 className="mt-2 text-3xl font-bold">المالية والحسابات</h1><p className="mt-2 text-sm text-white/70">المرحلة الأولى: دليل الحسابات والسنوات والفترات المالية · العملة الأساسية EGP</p></div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm hover:bg-white/10"><RefreshCw size={16}/> تحديث</button>
      </header>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[{ label: "الحسابات المسجلة", value: overview.accounts, icon: BookOpen }, { label: "السنوات المالية", value: overview.fiscalYears, icon: CalendarDays }, { label: "الفترات المفتوحة", value: overview.openPeriods, icon: ArrowDownUp }].map(item => <section key={item.label} className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-sm text-slate-500"><span>{item.label}</span><item.icon size={18}/></div><p className="mt-3 text-3xl font-bold">{item.value}</p></section>)}
      </div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#DCE4ED] bg-white p-1"><button onClick={() => setTab("accounts")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "accounts" ? "bg-[#071D49] text-white" : "text-[#071D49]"}`}>دليل الحسابات</button><button onClick={() => setTab("periods")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "periods" ? "bg-[#071D49] text-white" : "text-[#071D49]"}`}>السنوات والفترات</button></div>
        {tab === "accounts" ? <button onClick={() => setShowAccountForm(v => !v)} className="inline-flex items-center gap-2 rounded-xl bg-[#071D49] px-4 py-3 text-sm font-semibold text-white"><Plus size={17}/> حساب جديد</button> : <button onClick={() => setShowYearForm(v => !v)} className="inline-flex items-center gap-2 rounded-xl bg-[#071D49] px-4 py-3 text-sm font-semibold text-white"><Plus size={17}/> سنة مالية جديدة</button>}
      </div>

      {tab === "accounts" && <>
        {showAccountForm && <form onSubmit={submitAccount} className="mb-5 grid gap-3 rounded-2xl border border-[#E5EAF0] bg-white p-5 md:grid-cols-3">
          <label className="text-sm">كود الحساب<input required value={accountForm.code} onChange={e => setAccountForm(v => ({ ...v, code: e.target.value }))} className="mt-1 w-full rounded-lg border p-3" placeholder="مثال: 1101"/></label>
          <label className="text-sm">اسم الحساب بالعربية<input required value={accountForm.nameAr} onChange={e => setAccountForm(v => ({ ...v, nameAr: e.target.value }))} className="mt-1 w-full rounded-lg border p-3"/></label>
          <label className="text-sm">اسم الحساب بالإنجليزية<input value={accountForm.nameEn} onChange={e => setAccountForm(v => ({ ...v, nameEn: e.target.value }))} className="mt-1 w-full rounded-lg border p-3"/></label>
          <label className="text-sm">التصنيف<select value={accountForm.accountType} onChange={e => { const accountType = e.target.value as AccountType; setAccountForm(v => ({ ...v, accountType, normalBalance: typeDefaults[accountType], parentId: "" })); }} className="mt-1 w-full rounded-lg border bg-white p-3">{Object.entries(typeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label className="text-sm">الحساب الأب<select value={accountForm.parentId} onChange={e => setAccountForm(v => ({ ...v, parentId: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-3"><option value="">حساب رئيسي</option>{accountOptions.filter(x => x.accountType === accountForm.accountType).map(x => <option key={x.id} value={x.id}>{x.code} - {x.nameAr}</option>)}</select></label>
          <label className="text-sm">طبيعة الرصيد<select value={accountForm.normalBalance} onChange={e => setAccountForm(v => ({ ...v, normalBalance: e.target.value as "DEBIT" | "CREDIT" }))} className="mt-1 w-full rounded-lg border bg-white p-3"><option value="DEBIT">مدين</option><option value="CREDIT">دائن</option></select></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={accountForm.isPosting} onChange={e => setAccountForm(v => ({ ...v, isPosting: e.target.checked }))}/> حساب نهائي يقبل القيود</label>
          <div className="flex items-end gap-2"><button disabled={busy} className="rounded-lg bg-[#071D49] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">حفظ الحساب</button><button type="button" onClick={() => setShowAccountForm(false)} className="rounded-lg border px-5 py-3 text-sm">إلغاء</button></div>
        </form>}
        <section className="overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-right text-sm"><thead className="bg-[#F7F8FA] text-slate-600"><tr><th className="p-4">الكود</th><th className="p-4">اسم الحساب</th><th className="p-4">التصنيف</th><th className="p-4">الحساب الأب</th><th className="p-4">الطبيعة</th><th className="p-4">النوع</th><th className="p-4">الحالة</th></tr></thead><tbody>{accounts.map(a => <tr key={a.id} className="border-t border-slate-100"><td className="p-4 font-semibold">{a.code}</td><td className="p-4">{a.nameAr}{a.nameEn && <span className="block text-xs text-slate-400">{a.nameEn}</span>}</td><td className="p-4">{typeLabels[a.accountType]}</td><td className="p-4">{a.parent ? `${a.parent.code} - ${a.parent.nameAr}` : "—"}</td><td className="p-4">{a.normalBalance === "DEBIT" ? "مدين" : "دائن"}</td><td className="p-4">{a.isPosting ? "نهائي" : "رئيسي"}</td><td className="p-4">{a.isActive ? <span className="text-emerald-700">نشط</span> : <span className="text-slate-400">موقوف</span>}</td></tr>)}{!loading && accounts.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-500">لا توجد حسابات بعد. أضف الحسابات الرئيسية والفرعية من زر «حساب جديد».</td></tr>}</tbody></table></div></section>
      </>}

      {tab === "periods" && <>
        {showYearForm && <form onSubmit={submitYear} className="mb-5 grid gap-3 rounded-2xl border border-[#E5EAF0] bg-white p-5 md:grid-cols-4"><label className="text-sm">اسم السنة<input required value={yearForm.name} onChange={e => setYearForm(v => ({ ...v, name: e.target.value }))} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm">تاريخ البداية<input required type="date" value={yearForm.startDate} onChange={e => setYearForm(v => ({ ...v, startDate: e.target.value }))} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm">تاريخ النهاية<input required type="date" value={yearForm.endDate} onChange={e => setYearForm(v => ({ ...v, endDate: e.target.value }))} className="mt-1 w-full rounded-lg border p-3"/></label><div className="flex items-end gap-2"><button disabled={busy} className="rounded-lg bg-[#071D49] px-5 py-3 text-sm font-semibold text-white">إنشاء السنة والفترات</button><button type="button" onClick={() => setShowYearForm(false)} className="rounded-lg border px-5 py-3 text-sm">إلغاء</button></div><p className="text-xs text-slate-500 md:col-span-4">سيتم تقسيم السنة تلقائيًا إلى فترات شهرية، مع دعم السنة المالية غير المطابقة للسنة الميلادية.</p></form>}
        <div className="space-y-4">{years.map(year => <section key={year.id} className="overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F8FA] p-4"><div><h2 className="font-bold">{year.name}</h2><p className="mt-1 text-xs text-slate-500">{dateLabel(year.startDate)} – {dateLabel(year.endDate)} · {year.periods.length} فترة</p></div><button disabled={busy} onClick={() => void changeYear(year.id, year.status === "OPEN" ? "CLOSED" : "OPEN")} className="rounded-lg border border-[#DAD6EE] px-3 py-2 text-xs font-semibold">{year.status === "OPEN" ? "إغلاق السنة" : "فتح السنة"}</button></div><div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">{year.periods.map(period => <div key={period.id} className="rounded-xl border border-slate-100 p-3"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{period.name}</strong><span className={`rounded-full px-2 py-1 text-xs ${period.status === "OPEN" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{period.status === "OPEN" ? "مفتوحة" : "مغلقة"}</span></div><p className="mt-2 text-xs text-slate-500">{dateLabel(period.startDate)} – {dateLabel(period.endDate)}</p><button disabled={busy || year.status === "CLOSED"} onClick={() => void changePeriod(period.id, period.status === "OPEN" ? "CLOSED" : "OPEN")} className="mt-3 text-xs font-semibold text-[#071D49] disabled:opacity-40">{period.status === "OPEN" ? "إغلاق الفترة" : "فتح الفترة"}</button></div>)}</div></section>)}{!loading && years.length === 0 && <div className="rounded-2xl border border-[#E5EAF0] bg-white p-10 text-center text-slate-500">لم يتم إنشاء سنوات مالية بعد.</div>}</div>
      </>}
      {loading && <p className="mt-4 text-center text-sm text-slate-500">جارٍ تحميل البيانات...</p>}
      <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">تنبيه: هذه هي المرحلة الأولى من المحاسبة. لم يتم تفعيل القيود اليومية أو الترحيل أو الأرصدة بعد؛ لذلك لا تستخدم هذه الصفحة لتسجيل معاملات مالية فعلية قبل استكمال المراحل التالية.</p>
    </div>
  </main>;
}
