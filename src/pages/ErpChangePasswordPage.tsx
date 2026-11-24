import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LockKeyhole } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

type ChangePasswordResponse = {
  changed?: boolean;
  message?: string;
};

export default function ErpChangePasswordPage() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("تأكيد كلمة المرور غير مطابق.");
      return;
    }
    if (newPassword.length < 14) {
      setError("كلمة المرور الجديدة يجب ألا تقل عن 14 حرفًا.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/erp/auth/change-password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data: ChangePasswordResponse = await response.json().catch(() => ({}));
      if (!response.ok || !data.changed) {
        throw new Error(data.message || "تعذر تغيير كلمة المرور.");
      }

      setSuccess(data.message || "تم تغيير كلمة المرور بنجاح.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      window.setTimeout(() => navigate("/erp", { replace: true }), 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#F7F7FB] px-4 py-10">
      <section className="w-full max-w-lg rounded-3xl border border-[#E7E6F3] bg-white p-7 shadow-xl shadow-[#171441]/10 sm:p-10">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFEEFF] text-[#29245F]">
          <KeyRound size={27} />
        </div>
        <p className="text-sm font-bold tracking-wider text-[#625DB0]">إجراء أمني مطلوب</p>
        <h1 className="mt-2 text-2xl font-bold text-[#171441]">تعيين كلمة مرور جديدة</h1>
        <p className="mt-3 text-sm leading-7 text-gray-500">
          دي خطوة أول مرة فقط للحساب. اختار كلمة مرور خاصة بيك، وبعد نجاح التغيير هتنتقل للوحة ERP.
        </p>

        <div className="mt-5 rounded-xl border border-[#E2E0FF] bg-[#F7F7FF] p-4 text-sm leading-7 text-[#29245F]">
          لازم تكون 14 حرفًا على الأقل، وتحتوي على حرف صغير وحرف كبير ورقم، ومن غير مسافات.
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <PasswordField id="erp-current-password" label="كلمة المرور الحالية" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
          <PasswordField id="erp-new-password" label="كلمة المرور الجديدة" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
          <PasswordField id="erp-confirm-password" label="تأكيد كلمة المرور الجديدة" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />

          {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm leading-6 text-red-700">{error}</div>}
          {success && <div role="status" className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm leading-6 text-green-700">{success}</div>}

          <button type="submit" disabled={loading} className="min-h-12 w-full rounded-xl bg-[#29245F] px-5 font-semibold text-white transition hover:bg-[#171441] disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "جارٍ حفظ كلمة المرور..." : "حفظ كلمة المرور والمتابعة"}
          </button>
        </form>
      </section>
    </main>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
};

function PasswordField({ id, label, value, onChange, autoComplete }: PasswordFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-gray-700">{label}</label>
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-[#625DB0]">
        <LockKeyhole size={18} className="shrink-0 text-gray-400" />
        <input
          id={id}
          type="password"
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-12 w-full bg-transparent text-sm outline-none"
        />
      </div>
    </div>
  );
}
