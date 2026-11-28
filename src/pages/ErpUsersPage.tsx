import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw, UserPlus, ShieldCheck, Users } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
type Role = { id: string; code: string; nameAr: string; isSystem: boolean; permissionIds: string[] };
type Permission = { id: string; code: string; module: string; action: string; description?: string | null };
type Department = { id: string; nameAr: string };
type User = {
  id: string; username: string; email: string | null; displayName: string;
  isActive: boolean; mustChangePassword: boolean; department: Department | null;
  roles: { role: { id: string; code: string; nameAr: string } }[];
};
type Payload = { users: User[]; roles: Role[]; departments: Department[]; permissions: Permission[] };

const actionNames: Record<string, string> = {
  view: "عرض", create: "إضافة", update: "تعديل", delete: "حذف",
  approve: "اعتماد", export: "تصدير", manage: "إدارة",
};

export default function ErpUsersPage() {
  const [data, setData] = useState<Payload>({ users: [], roles: [], departments: [], permissions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [editingRoleId, setEditingRoleId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/management`, { credentials: "include" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "تعذر تحميل بيانات الإدارة.");
      setData(body);
      if (!roleId && body.roles?.length) setRoleId(body.roles.find((r: Role) => r.code !== "SUPER_ADMIN")?.id || "");
    } catch (e) { setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {};
    data.permissions.forEach(p => { (groups[p.module] ||= []).push(p); });
    return groups;
  }, [data.permissions]);

  async function createEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/users`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, username, email, password, roleId, departmentId }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "تعذر إنشاء الموظف.");
      setDisplayName(""); setUsername(""); setEmail(""); setPassword("");
      setNotice("تم إنشاء الحساب. سيُطلب من الموظف تغيير كلمة المرور عند أول دخول.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إنشاء الموظف."); }
    finally { setSaving(false); }
  }

  async function toggleUser(user: User) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/users/${user.id}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "تعذر تحديث حالة الحساب.");
      setNotice(user.isActive ? "تم تعطيل الحساب وإنهاء جلساته." : "تم تفعيل الحساب.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الحساب."); }
  }

  function openRole(role: Role) {
    setEditingRoleId(role.id);
    setSelectedPermissions(role.permissionIds);
  }
  async function savePermissions() {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/roles/${editingRoleId}/permissions`, {
        method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionIds: selectedPermissions }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "تعذر حفظ الصلاحيات.");
      setNotice("تم تحديث صلاحيات الدور. سيُطلب من مستخدميه تسجيل الدخول مجددًا.");
      setEditingRoleId(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر حفظ الصلاحيات."); }
    finally { setSaving(false); }
  }

  return <main dir="rtl" className="min-h-screen bg-[#F7F8FA] px-4 py-7 text-[#071D49] sm:px-7">
    <div className="mx-auto max-w-7xl">
      <Link to="/erp" className="mb-5 inline-flex items-center gap-2 text-sm text-[#1765A8]"><ArrowRight size={17}/> العودة إلى ERP</Link>
      <header className="mb-6 rounded-3xl bg-[#071D49] p-6 text-white sm:p-8">
        <p className="text-xs font-bold tracking-widest text-[#A6A9AE]">BASMA FUTURE · ERP</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">إدارة الموظفين والصلاحيات</h1>
        <p className="mt-2 text-sm text-white/70">إنشاء حسابات الموظفين والتحكم في الأدوار والصلاحيات من مكان واحد.</p>
      </header>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Users className="text-[#1765A8]"/><h2 className="text-lg font-bold">حسابات الموظفين ({data.users.length})</h2></div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4ED] bg-white px-4 py-2.5 text-sm"><RefreshCw size={16}/> تحديث</button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <section className="mb-7 rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-bold"><UserPlus size={19} className="text-[#1765A8]"/> إنشاء حساب موظف</h2>
        <form onSubmit={createEmployee} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold">اسم الموظف<input required value={displayName} onChange={e=>setDisplayName(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] px-3 font-normal" /></label>
          <label className="text-sm font-semibold">اسم المستخدم<input required pattern="[a-zA-Z0-9._-]{3,80}" value={username} onChange={e=>setUsername(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] px-3 font-normal" /></label>
          <label className="text-sm font-semibold">البريد الإلكتروني (اختياري)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] px-3 font-normal" /></label>
          <label className="text-sm font-semibold">كلمة مرور مؤقتة<input required type="password" minLength={14} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] px-3 font-normal" /><span className="mt-1 block text-xs font-normal text-gray-500">14 حرفًا على الأقل، حرف كبير وصغير ورقم، دون مسافات.</span></label>
          <label className="text-sm font-semibold">الدور الوظيفي<select required value={roleId} onChange={e=>setRoleId(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] bg-white px-3 font-normal"><option value="">اختر الدور</option>{data.roles.filter(r=>r.code!=="SUPER_ADMIN").map(r=><option key={r.id} value={r.id}>{r.nameAr} · {r.code}</option>)}</select></label>
          <label className="text-sm font-semibold">القسم<select value={departmentId} onChange={e=>setDepartmentId(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#DCE4ED] bg-white px-3 font-normal"><option value="">بدون قسم</option>{data.departments.map(d=><option key={d.id} value={d.id}>{d.nameAr}</option>)}</select></label>
          <div className="md:col-span-2"><button disabled={saving || loading || !roleId} className="rounded-xl bg-[#071D49] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "جارٍ الحفظ..." : "إنشاء حساب الموظف"}</button></div>
        </form>
      </section>

      <section className="mb-7 overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-sm">
        <div className="border-b border-[#EEE] p-5 font-bold">الموظفون الحاليون</div>
        {loading ? <p className="p-6 text-sm text-gray-500">جارٍ تحميل البيانات...</p> : <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead className="bg-[#F7F8FA] text-gray-500"><tr><th className="p-4">الموظف</th><th className="p-4">اسم المستخدم</th><th className="p-4">القسم</th><th className="p-4">الدور</th><th className="p-4">الحالة</th><th className="p-4">إجراء</th></tr></thead>
            <tbody>{data.users.map(user=><tr key={user.id} className="border-t border-[#EEF2F6]">
              <td className="p-4 font-semibold">{user.displayName}</td><td dir="ltr" className="p-4 text-right">{user.username}</td><td className="p-4">{user.department?.nameAr || "—"}</td>
              <td className="p-4">{user.roles.map(x=>x.role.nameAr).join("، ") || "—"}</td>
              <td className="p-4"><span className={`rounded-full px-3 py-1 text-xs ${user.isActive?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700"}`}>{user.isActive?"نشط":"معطل"}</span></td>
              <td className="p-4"><button onClick={()=>void toggleUser(user)} className="rounded-lg border border-[#DCE4ED] px-3 py-2 text-xs">{user.isActive?"تعطيل":"تفعيل"}</button></td>
            </tr>)}</tbody>
          </table>
          {!data.users.length && <p className="p-6 text-sm text-gray-500">لا توجد حسابات موظفين حتى الآن.</p>}
        </div>}
      </section>

      <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-bold"><ShieldCheck size={19} className="text-[#1765A8]"/> الأدوار والصلاحيات</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.roles.map(role=><article key={role.id} className="rounded-xl border border-[#E5EAF0] p-4">
          <div className="font-bold">{role.nameAr}</div><div dir="ltr" className="mt-1 text-xs text-gray-500">{role.code}</div>
          <div className="mt-2 text-xs text-gray-500">{role.permissionIds.length} صلاحية</div>
          {role.code==="SUPER_ADMIN" ? <p className="mt-3 text-xs text-emerald-700">كل الصلاحيات — دور محمي</p> : <button onClick={()=>openRole(role)} className="mt-3 rounded-lg bg-[#EEF2F6] px-3 py-2 text-xs font-bold text-[#071D49]">تعديل الصلاحيات</button>}
        </article>)}</div>
        {editingRoleId && <div className="mt-6 rounded-xl border border-[#DAD7F4] bg-[#F7F8FA] p-4">
          <div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-bold">تحديد صلاحيات الدور</h3><button onClick={()=>setEditingRoleId("")} className="text-sm text-gray-500">إغلاق</button></div>
          <div className="grid gap-4 md:grid-cols-2">{Object.entries(groupedPermissions).map(([module, perms])=><div key={module} className="rounded-lg bg-white p-3">
            <h4 className="mb-2 font-bold">{module}</h4><div className="grid grid-cols-2 gap-2">{perms.map(p=><label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedPermissions.includes(p.id)} onChange={e=>setSelectedPermissions(old=>e.target.checked?[...old,p.id]:old.filter(x=>x!==p.id))}/>{actionNames[p.action] || p.action}</label>)}</div>
          </div>)}</div>
          <button disabled={saving} onClick={()=>void savePermissions()} className="mt-4 rounded-xl bg-[#071D49] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving?"جارٍ الحفظ...":"حفظ الصلاحيات"}</button>
        </div>}
      </section>
      <p className="mt-5 text-xs leading-6 text-gray-500">تُطبق الصلاحيات من الخادم. إنشاء الموظف يتطلب تعيين دور، ويُطلب منه تغيير كلمة المرور المؤقتة عند أول تسجيل دخول.</p>
    </div>
  </main>;
}
