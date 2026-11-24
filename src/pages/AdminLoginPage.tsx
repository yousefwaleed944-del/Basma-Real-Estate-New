
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff, LockKeyhole } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";
const TOKEN_KEY = "basma-admin-token";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (localStorage.getItem(TOKEN_KEY)) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.token) {
        throw new Error(data.message || "تعذر تسجيل الدخول.");
      }

      localStorage.setItem(TOKEN_KEY, data.token);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر الاتصال بالسيرفر. تأكد أنه يعمل."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#FFFFFF] px-4 py-10"
    >
      <section className="w-full max-w-md rounded-3xl border border-[#E8E7F2] bg-white p-7 shadow-xl shadow-[#101C32]/5 sm:p-10">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-3 text-[#101C32]"
        >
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
            <span className="text-xs text-gray-500">الإدارة العقارية</span>
          </span>
        </Link>

        <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0EFFB] text-[#101C32]">
          <LockKeyhole size={27} />
        </div>

        <h1 className="text-2xl font-bold text-[#101C32]">
          تسجيل دخول الإدارة
        </h1>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          سجّل الدخول لإدارة المشروعات والوحدات العقارية.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              اسم المستخدم
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-[#101C32]">
              <Building2 size={19} className="shrink-0 text-gray-400" />
              <input
                id="username"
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
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              كلمة المرور
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-[#101C32]">
              <LockKeyhole size={18} className="shrink-0 text-gray-400" />
              <input
                id="password"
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
                className="text-gray-400 hover:text-[#101C32]"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm leading-6 text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full rounded-xl bg-[#101C32] px-5 font-semibold text-white transition hover:bg-[#101C32] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-gray-400">
          لوحة إدارة خاصة ومحمية
        </p>
      </section>
    </main>
  );
}
