import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, X } from "lucide-react";
import { getTrackingSessionId, trackLeadSuccess } from "../lib/tracking";

type AppointmentModalProps = {
  open: boolean;
  onClose: () => void;
  property: {
    id: string;
    title?: string | null;
    code?: string | null;
    city?: string | null;
    type?: string | null;
    purpose?: string | null;
  };
  apiBase: string;
};

export default function AppointmentModal({ open, onClose, property, apiBase }: AppointmentModalProps) {
  const today = useMemo(() => {
    const date = new Date();
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  }, []);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("أود معاينة هذا العقار، الرجاء التواصل لتأكيد الموعد.");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const intent = property.purpose?.toLowerCase() === "rent" ? "rent" : "buy";
    const notes = [
      "طلب حجز معاينة عقار",
      `العقار: ${property.title || "وحدة عقارية"}`,
      `كود العقار: ${property.code || property.id}`,
      `موعد المعاينة المطلوب: ${date}`,
      `رسالة العميل: ${message.trim()}`,
    ].join("\n");

    try {
      const response = await fetch(`${apiBase}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          intent,
          propertyType: property.type || "OTHER",
          preferredArea: property.city || "غير محدد",
          notes,
          source: "property_viewing_request",
          trackingSessionId: getTrackingSessionId(),
          landingPage: window.location.href,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "تعذر إرسال طلب المعاينة. حاول مرة أخرى.");
      setSuccess(true);
      trackLeadSuccess({ form: "property_viewing", propertyId: String(property.id || "") });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "حدث خطأ أثناء إرسال الطلب.");
    } finally {
      setSubmitting(false);
    }
  }

  function closeModal() {
    if (submitting) return;
    setName("");
    setPhone("");
    setDate("");
    setMessage("أود معاينة هذا العقار، الرجاء التواصل لتأكيد الموعد.");
    setError("");
    setSuccess(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/65 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <section dir="rtl" role="dialog" aria-modal="true" aria-labelledby="appointment-title" className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <button type="button" onClick={closeModal} aria-label="إغلاق" disabled={submitting} className="absolute left-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40">
          <X size={20} />
        </button>
        <div className="mb-6 rounded-t-lg bg-sky-500 px-4 py-3 text-center">
          <h2 id="appointment-title" className="text-2xl font-black text-white">تحديد معاينة</h2>
          <p className="mt-1 text-sm text-white/90">{property.title || "العقار المحدد"}{property.code ? ` · كود ${property.code}` : ""}</p>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div>
            <h3 className="mt-4 text-xl font-black text-slate-900">تم استلام طلب المعاينة</h3>
            <p className="mt-2 leading-7 text-slate-600">شكرًا لك. سيقوم فريق بصمة مستقبل بالتواصل معك لتأكيد الموعد.</p>
            <button type="button" onClick={closeModal} className="mt-6 rounded-xl bg-[#071D49] px-8 py-3 font-bold text-white">إغلاق</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-center font-semibold text-slate-700">الاسم</span>
              <input required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="min-h-12 w-full rounded-lg border border-slate-300 px-3 text-center outline-none transition focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/10" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-center font-semibold text-slate-700">الهاتف</span>
              <input required type="tel" inputMode="tel" autoComplete="tel" pattern="[0-9+()\\s-]{8,20}" title="أدخل رقم هاتف صحيحًا" value={phone} onChange={(event) => setPhone(event.target.value)} className="min-h-12 w-full rounded-lg border border-slate-300 px-3 text-center outline-none transition focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/10" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-center font-semibold text-slate-700">يوم المعاينة</span>
              <span className="relative block">
                <CalendarDays className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={19} />
                <input required type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} className="min-h-12 w-full rounded-lg border border-slate-300 px-10 text-center outline-none transition focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/10" />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-center font-semibold text-slate-700">الرسالة</span>
              <textarea rows={3} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} className="w-full resize-y rounded-lg border border-slate-300 p-3 text-center leading-7 outline-none transition focus:border-[#071D49] focus:ring-2 focus:ring-[#071D49]/10" />
            </label>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={submitting} className="min-h-12 w-full rounded-lg bg-[#22236B] px-5 py-3 text-lg font-bold text-white transition hover:bg-[#071D49] disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "جارٍ إرسال الطلب..." : "إرسال طلب المعاينة"}
            </button>
            <p className="text-center text-xs text-slate-500">إرسال الطلب لا يعني تأكيد الموعد؛ سيتواصل معك فريقنا لتأكيده.</p>
          </form>
        )}
      </section>
    </div>
  );
}
