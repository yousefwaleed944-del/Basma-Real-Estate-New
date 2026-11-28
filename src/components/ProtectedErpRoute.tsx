import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

type SessionResponse = {
  authenticated?: boolean;
  mustChangePassword?: boolean;
  message?: string;
};

type Status = "loading" | "authenticated" | "unauthenticated" | "error";

export default function ProtectedErpRoute() {
  const location = useLocation();
  const [status, setStatus] = useState<Status>("loading");
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [retry, setRetry] = useState(0);
  const [checkedPath, setCheckedPath] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      setStatus("loading");
      try {
        const response = await fetch(`${API_BASE}/api/erp/auth/me`, {
          method: "GET",
          credentials: "include",
          signal: controller.signal,
        });

        if (response.status === 401) {
          setCheckedPath(location.pathname);
          setStatus("unauthenticated");
          return;
        }
        if (!response.ok) {
          throw new Error("تعذر التحقق من جلسة ERP.");
        }

        const data: SessionResponse = await response.json();
        if (!data.authenticated) {
          setCheckedPath(location.pathname);
          setStatus("unauthenticated");
          return;
        }

        setMustChangePassword(Boolean(data.mustChangePassword));
        setCheckedPath(location.pathname);
        setStatus("authenticated");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    checkSession();
    return () => controller.abort();
  }, [retry, location.pathname]);

  if (status === "loading" || checkedPath !== location.pathname) {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#F7F8FA]">
        <p className="text-sm font-semibold text-[#071D49]">جارٍ التحقق من جلسة ERP...</p>
      </main>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/erp/login" replace state={{ from: location.pathname }} />;
  }

  if (status === "error") {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4">
        <section className="w-full max-w-md rounded-2xl border bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#071D49]">تعذر الاتصال بنظام ERP</h1>
          <p className="mt-2 text-sm text-gray-500">تأكد أن الـ Backend يعمل ثم أعد المحاولة.</p>
          <button onClick={() => setRetry((value) => value + 1)} className="mt-5 rounded-xl bg-[#071D49] px-5 py-3 text-sm font-semibold text-white">
            إعادة المحاولة
          </button>
        </section>
      </main>
    );
  }

  const isChangePasswordPage = location.pathname === "/erp/change-password";
  if (mustChangePassword && !isChangePasswordPage) {
    return <Navigate to="/erp/change-password" replace />;
  }
  if (!mustChangePassword && isChangePasswordPage) {
    return <Navigate to="/erp" replace />;
  }

  return <Outlet />;
}
