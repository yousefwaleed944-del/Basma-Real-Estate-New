import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff, LockKeyhole } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

type LoginResponse = {
  authenticated?: boolean;
  mustChangePassword?: boolean;
  message?: string;
};

export default function ErpLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data: LoginResponse = await response.json().catch(() => ({}));
      if (!response.ok || !data.authenticated) {
        throw new Error(data.message || "تعذر تسجيل الدخول.");
      }

      navigate(data.mustChangePassword ? "/erp/change-password" : "/erp", {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر الاتصال بالسيرفر. تأكد أنه يعمل."
      );
    } finally {
      setLoading(false);
      setPassword("");
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#F7F7FB] px-4 py-10"
    >
      <section className="w-full max-w-md rounded-3xl border border-[#E7E6F3] bg-white p-7 shadow-xl shadow-[#171441]/10 sm:p-10">
        <Link to="/" className="mb-8 inline-flex items-center gap-3 text-[#171441]">
          <img
            src="/basma-mostaqbal-logo.png"
            alt="بصمة المستقبل"
            className="h-14 w-14 rounded-xl object-contain"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
          <span>
            <span className="block text-lg font-bold">بصمة المستقبل</span>
            <span className="text-xs text-gray-500">نظام تخطيط موارد المؤسسة ERP</span>
          </span>
        </Link>

        <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFEEFF] text-[#29245F]">
          <LockKeyhole size={27} />
        </div>

        <p className="text-sm font-bold tracking-wider text-[#625DB0]">BASMA FUTURE</p>
        <h1 className="mt-2 text-2xl font-bold text-[#171441]">تسجيل دخول ERP</h1>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          سجّل الدخول للوصول إلى الأنظمة الداخلية حسب صلاحيات حسابك.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="erp-username" className="mb-2 block text-sm font-semibold text-gray-700">
              اسم المستخدم
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-[#625DB0]">
              <Building2 size={19} className="shrink-0 text-gray-400" />
              <input
                id="erp-username"
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="min-h-12 w-full bg-transparent text-sm outline-none"
                placeholder="اسم المستخدم"
              />
            </div>
          </div>

          <div>
            <label htmlFor="erp-password" className="mb-2 block text-sm font-semibold text-gray-700">
              كلمة المرور
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-[#625DB0]">
              <LockKeyhole size={18} className="shrink-0 text-gray-400" />
              <input
                id="erp-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-12 w-full bg-transparent text-sm outline-none"
                placeholder="كلمة المرور"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="text-gray-400 hover:text-[#29245F]"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm leading-6 text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full rounded-xl bg-[#29245F] px-5 font-semibold text-white transition hover:bg-[#171441] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "جارٍ التحقق..." : "دخول النظام"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-gray-400">
          نظام داخلي محمي — الدخول للمستخدمين المصرح لهم فقط
        </p>
      </section>
    </main>
  );
}
