
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";
const TOKEN_KEY = "basma-admin-token";

export default function ProtectedAdminRoute() {
  const location = useLocation();
  const [status, setStatus] = useState<"checking" | "valid" | "invalid">(
    "checking"
  );

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setStatus("invalid");
      return;
    }

    fetch(`${API_BASE}/api/admin/session`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => {
        if (!response.ok) {
          localStorage.removeItem(TOKEN_KEY);
          throw new Error("Invalid session");
        }
        return response.json();
      })
      .then((data) => {
        if (active) setStatus(data.authenticated ? "valid" : "invalid");
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        if (active) setStatus("invalid");
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F7F7FB] text-[#29245F]"
      >
        جارٍ التحقق من جلسة الإدارة...
      </div>
    );
  }

  if (status === "invalid") {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
