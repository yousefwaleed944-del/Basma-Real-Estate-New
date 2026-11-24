import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, BadgeDollarSign, Building2, ClipboardList, FileText,
  KeyRound, LogOut, UserCog,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

type ErpUser = {
  username: string;
  email: string | null;
  displayName: string;
};

type SessionResponse = {
  user?: ErpUser;
  roles?: string[];
  permissions?: string[];
};

const modules = [
  { title: "العقود والحجوزات", description: "إدارة حجز الوحدة ومتابعة تحويل الحجز إلى عقد.", icon: FileText, path: "/erp/contracts", permission: "contracts.view" },
  { title: "المالية والحسابات", description: "القيود اليومية والمدفوعات والمصروفات.", icon: BadgeDollarSign, path: "/erp/finance", permission: "finance.view" },
  { title: "العمليات العقارية", description: "متابعة الوحدات والمشروعات والعمليات الداخلية.", icon: Building2, path: null, permission: "operations.view" },
  { title: "التقارير", description: "تقارير الأداء والعمليات حسب صلاحيات المستخدم.", icon: Activity, path: null, permission: "reports.view" },
];

export default function ErpDashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<ErpUser | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/erp/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("تعذر تحميل بيانات المستخدم.");
        return response.json() as Promise<SessionResponse>;
      })
      .then((data) => {
        if (!active) return;
        setUser(data.user || null);
        setRoles(data.roles || []);
        setPermissions(data.permissions || []);
      })
      .catch(() => {
        if (active) navigate("/erp/login", { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [navigate]);

  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("تعذر إنهاء الجلسة.");
      navigate("/erp/login", { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "تعذر تسجيل الخروج.");
    }
  }

  if (loading) {
    return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#F7F7FB] text-[#29245F]">جارٍ تحميل لوحة ERP...</main>;
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#F7F7FB] px-4 py-6 text-[#171441] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#171441] p-6 text-white sm:p-8">
          <div>
            <p className="text-sm font-bold tracking-widest text-[#C9C6FF]">BASMA FUTURE · ERP</p>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">لوحة نظام إدارة المؤسسة</h1>
            <p className="mt-2 text-sm text-white/70">مساحة العمل الداخلية لشركة بصمة المستقبل العقارية.</p>
          </div>
          <button onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm hover:bg-white/10">
            <LogOut size={17} /> تسجيل الخروج
          </button>
        </header>

        {logoutError && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{logoutError}</p>}

        <section className="mb-7 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E7E6F3] bg-white p-5">
            <p className="text-sm text-gray-500">المستخدم الحالي</p>
            <h2 className="mt-2 text-xl font-bold">{user?.displayName || "مستخدم ERP"}</h2>
            <p className="mt-1 text-sm text-gray-500" dir="ltr">{user?.email || user?.username}</p>
          </div>
          <div className="rounded-2xl border border-[#E7E6F3] bg-white p-5">
            <p className="text-sm text-gray-500">الأدوار الممنوحة</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {roles.length ? roles.map((role) => (
                <span key={role} className="rounded-full bg-[#EFEEFF] px-3 py-1.5 text-xs font-bold text-[#29245F]">{role}</span>
              )) : <span className="text-sm text-gray-400">لا توجد أدوار معروضة</span>}
            </div>
          </div>
        </section>

        <div className="mb-4 flex items-center gap-2">
          <ClipboardList size={20} className="text-[#625DB0]" />
          <h2 className="text-lg font-bold">وحدات النظام</h2>
        </div>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(roles.includes("SUPER_ADMIN") || permissions.includes("users.manage")) && <button onClick={() => navigate("/erp/users")} className="rounded-2xl border border-[#DAD7F4] bg-white p-6 text-right transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFEEFF] text-[#29245F]"><UserCog size={23} /></span>
            <h3 className="mt-5 text-lg font-bold">إدارة الموظفين والصلاحيات</h3>
            <p className="mt-2 min-h-12 text-sm leading-7 text-gray-500">إنشاء حسابات الموظفين وتعيين الأدوار والتحكم في الصلاحيات.</p>
            <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#625DB0]">فتح الإدارة</span>
          </button>}
          {modules.map(({ title, description, icon: Icon, path, permission }) => {
            const allowed = roles.includes("SUPER_ADMIN") || permissions.includes(permission);
            const content = (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFEEFF] text-[#29245F]"><Icon size={23} /></span>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-7 text-gray-500">{description}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-gray-400">
                  <KeyRound size={14} /> {path && allowed ? "فتح الوحدة" : path ? "لا تملك صلاحية الوصول" : "سيتم تفعيل الوحدة في المرحلة التالية"}
                </span>
              </>
            );
            return path && allowed ? (
              <button key={title} type="button" onClick={() => navigate(path)} className="rounded-2xl border border-[#E7E6F3] bg-white p-6 text-right transition hover:-translate-y-0.5 hover:shadow-lg">{content}</button>
            ) : (
              <article key={title} className="rounded-2xl border border-[#E7E6F3] bg-white p-6 text-right">{content}</article>
            );
          })}
        </section>

        <p className="mt-7 text-center text-xs leading-6 text-gray-400">
          يتم إظهار البيانات والوظائف الفعلية بعد بناء كل وحدة وربطها بصلاحياتها على الخادم.
        </p>
      </div>
    </main>
  );
}
