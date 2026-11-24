import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import { getTrackingSessionId, trackLeadSuccess } from "../lib/tracking";

const propertyTypes = ["apartment", "villa", "townhouse", "duplex", "chalet", "office", "retail", "clinic"];
const areas = ["New Cairo", "New Administrative Capital", "Sheikh Zayed", "6th of October", "North Coast", "Other"];

export default function RequestPropertyPage() {
  const { t, direction } = useI18n();
  const [intent, setIntent] = useState("buy");
  const [type, setType] = useState("apartment");
  const [budget, setBudget] = useState("5000000");
  const [area, setArea] = useState("New Cairo");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true); setSent(false); setSubmitError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data = Object.fromEntries(form.entries());
    const params = new URLSearchParams(window.location.search);
    const payload = {
      name: String(data.name || ""), phone: String(data.phone || ""), intent, propertyType: type, preferredArea: area,
      budgetMax: budget || null, areaMin: data.areaFrom || null, areaMax: data.areaTo || null,
      bedrooms: data.bedrooms || null, payment: data.payment || "flexible", notes: data.notes || null,
      source: params.get("utm_source") ? "campaign" : document.referrer ? "referral" : "website",
      campaign: params.get("utm_campaign") || null, utmSource: params.get("utm_source") || null,
      utmMedium: params.get("utm_medium") || null, utmCampaign: params.get("utm_campaign") || null,
      trackingSessionId: getTrackingSessionId(), landingPage: window.location.pathname, referrer: document.referrer || null
    };
    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:4000";
      const response = await fetch(`${apiBase}/api/inquiries`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("تعذر إرسال الطلب. حاول مرة أخرى.", "Could not submit your request. Please try again."));
      setSent(true);
      trackLeadSuccess({ form: "property_request" });
      formElement.reset();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t("حدث خطأ أثناء إرسال الطلب.", "An error occurred while submitting your request."));
    } finally { setSubmitting(false); }
  }

  const typeLabels: Record<string, [string, string]> = {
    apartment: ["شقة", "Apartment"], villa: ["فيلا", "Villa"], townhouse: ["تاون هاوس", "Townhouse"], duplex: ["دوبلكس", "Duplex"], chalet: ["شاليه", "Chalet"], office: ["مكتب إداري", "Office"], retail: ["محل تجاري", "Retail space"], clinic: ["عيادة", "Clinic"],
  };
  const areaLabels: Record<string, [string, string]> = {
    "New Cairo": ["القاهرة الجديدة", "New Cairo"], "New Administrative Capital": ["العاصمة الإدارية الجديدة", "New Administrative Capital"], "Sheikh Zayed": ["الشيخ زايد", "Sheikh Zayed"], "6th of October": ["6 أكتوبر", "6th of October"], "North Coast": ["الساحل الشمالي", "North Coast"], Other: ["منطقة أخرى", "Other area"],
  };

  return <div dir={direction} className="min-h-screen bg-[#FFFFFF] text-[#101C32]"><Navbar/><main>
    <section className="bg-[#101C32] px-5 pb-14 pt-36 text-white sm:px-8 md:pb-20 md:pt-44 lg:px-12"><div className="mx-auto max-w-[1440px]"><p className="text-[10px] font-bold tracking-[0.3em] text-[#C6A66B]">{t("طلب عقارك", "PROPERTY MATCHING")}</p><h1 className="mt-5 max-w-4xl text-4xl font-medium leading-tight sm:text-5xl md:text-6xl">{t("قول لنا مواصفاتك، ونساعدك تلاقي الأنسب.", "Tell us what matters. We'll help you find the right fit.")}</h1><p className="mt-5 max-w-2xl text-sm leading-8 text-white/70 sm:text-base">{t("بدل ما تدور وسط اختيارات كتير، حدد احتياجك الأساسي وسيب لفريقنا مهمة تضييق الاختيارات المناسبة.", "Instead of sorting through endless listings, share your key requirements and let our team narrow down the options.")}</p><div className="mt-7 flex flex-wrap gap-5 text-xs text-white/70"><span>✓ {t("خطوات واضحة", "Clear steps")}</span><span>✓ {t("اختيارات حسب احتياجك", "Matched to your needs")}</span><span>✓ {t("بدون بيانات غير ضرورية", "No unnecessary fields")}</span></div></div></section>
    <section className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 sm:px-8 md:py-16 lg:grid-cols-[0.65fr_1.35fr] lg:px-12">
      <aside className="space-y-5"><div className="border border-[#E7E1D6] bg-white p-6"><p className="text-[10px] font-bold tracking-[0.25em] text-[#101C32]">{t("كيف نبدأ؟", "HOW IT WORKS")}</p><div className="mt-5 space-y-5">{[["01", "حدد الهدف", "Choose your goal", "شراء أو إيجار أو استثمار.", "Buy, rent or invest."],["02", "أضف الأساسيات", "Add the essentials", "النوع والمنطقة والميزانية.", "Type, area and budget."],["03", "نراجع الخيارات", "We review matches", "يتم التواصل معك لمناقشة المتاح.", "Our team follows up on suitable options."]].map((s) => <div key={s[0]} className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#E7D7B4] text-xs text-[#101C32]">{s[0]}</span><div><h3 className="text-sm font-semibold">{t(s[1],s[2])}</h3><p className="mt-1 text-xs leading-6 text-slate-500">{t(s[3],s[4])}</p></div></div>)}</div></div><div className="bg-[#EEEAE1] p-6"><p className="text-sm font-semibold">{t("لسه بتستكشف؟", "Still exploring?")}</p><p className="mt-2 text-xs leading-6 text-slate-600">{t("تقدر تبدأ بتصفح العقارات الموجودة وتعود للنموذج وقت ما تحدد احتياجك.", "Browse available listings first and return when you have a clearer idea of what you need.")}</p><Link to="/properties" className="mt-4 inline-flex text-sm font-semibold text-[#8D6C36] hover:underline">{t("تصفح العقارات", "Browse properties")} ↗</Link></div></aside>
      <form onSubmit={handleSubmit} className="border border-[#E7E1D6] bg-white p-5 sm:p-8 md:p-10">
        <div className="mb-7"><p className="text-[10px] font-bold tracking-[0.25em] text-[#101C32]">{t("احتياجاتك العقارية", "YOUR REQUIREMENTS")}</p><h2 className="mt-2 text-2xl font-medium">{t("خصص بحثك", "Personalize your search")}</h2><p className="mt-2 text-xs leading-6 text-slate-500">{t("الحقول بعلامة * مطلوبة، والباقي اختياري.", "Fields marked * are required. Everything else is optional.")}</p></div>
        <fieldset><legend className="mb-3 text-xs font-semibold text-slate-600">{t("أبحث عن", "I'm looking to")} *</legend><div className="grid grid-cols-3 gap-2">{[["buy","شراء","Buy"],["rent","إيجار","Rent"],["invest","استثمار","Invest"]].map(([v,ar,en])=><button type="button" key={v} onClick={()=>setIntent(v)} aria-pressed={intent===v} className={`min-h-12 border px-3 text-sm transition ${intent===v ? "border-[#101C32] bg-[#101C32] font-semibold text-white" : "border-[#DCD6CA] bg-[#FCFBF8] text-slate-600 hover:border-[#101C32]"}`}>{t(ar,en)}</button>)}</div><input type="hidden" name="intent" value={intent}/></fieldset>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-600">{t("نوع العقار", "Property type")} *<select value={type} onChange={e=>setType(e.target.value)} className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#101C32] outline-none focus:border-[#101C32]">{propertyTypes.map(v=><option key={v} value={v}>{t(typeLabels[v][0],typeLabels[v][1])}</option>)}</select><input type="hidden" name="propertyType" value={type}/></label>
          <label className="text-xs font-medium text-slate-600">{t("المنطقة المفضلة", "Preferred area")} *<select value={area} onChange={e=>setArea(e.target.value)} className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#101C32] outline-none focus:border-[#101C32]">{areas.map(v=><option key={v} value={v}>{t(areaLabels[v][0],areaLabels[v][1])}</option>)}</select><input type="hidden" name="preferredArea" value={area}/></label>
          <label className="text-xs font-medium text-slate-600">{t("الميزانية القصوى (جنيه)", "Maximum budget (EGP)")}<input type="number" min="0" step="50000" value={budget} onChange={e=>setBudget(e.target.value)} name="budget" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#101C32] outline-none focus:border-[#101C32]" placeholder={t("مثال: 5000000", "e.g. 5000000")}/></label>
          <label className="text-xs font-medium text-slate-600">{t("طريقة السداد", "Payment preference")}<select name="payment" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm text-[#101C32] outline-none focus:border-[#101C32]"><option value="flexible">{t("مرن / اقترحوا عليّ", "Flexible / advise me")}</option><option value="cash">{t("كاش", "Cash")}</option><option value="installments">{t("تقسيط", "Installments")}</option></select></label>
          <label className="text-xs font-medium text-slate-600">{t("المساحة من (م²)", "Minimum area (m²)")}<input name="areaFrom" type="number" min="0" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm outline-none focus:border-[#101C32]" placeholder="100"/></label>
          <label className="text-xs font-medium text-slate-600">{t("المساحة إلى (م²)", "Maximum area (m²)")}<input name="areaTo" type="number" min="0" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm outline-none focus:border-[#101C32]" placeholder="200"/></label>
          <label className="text-xs font-medium text-slate-600">{t("عدد غرف النوم", "Bedrooms")}<select name="bedrooms" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm outline-none focus:border-[#101C32]"><option value="">{t("بدون تحديد", "No preference")}</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}{n===5?"+":""}</option>)}</select></label>
          <label className="text-xs font-medium text-slate-600">{t("الاسم", "Your name")} *<input required name="name" autoComplete="name" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm outline-none focus:border-[#101C32]" placeholder={t("الاسم الكامل", "Full name")}/></label>
          <label className="text-xs font-medium text-slate-600">{t("رقم الهاتف", "Phone number")} *<input required name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+()\-\s]{8,20}" className="mt-2 min-h-12 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 text-sm outline-none focus:border-[#101C32]" placeholder="+20 1X XXXX XXXX"/></label>
          <label className="text-xs font-medium text-slate-600 sm:col-span-2">{t("تفاصيل إضافية", "Additional details")}<textarea name="notes" rows={3} className="mt-2 w-full border border-[#DCD6CA] bg-[#FCFBF8] px-3 py-3 text-sm outline-none focus:border-[#101C32]" placeholder={t("مثلاً: استلام فوري، تشطيب، حديقة، فيو...", "e.g. ready to move, finishing, garden, view...")}/></label>
        </div>
        <p className="mt-4 text-[11px] leading-6 text-slate-500">{t("سيتم حفظ بيانات طلبك بشكل آمن ليتمكن فريق بصمة مستقبل من التواصل معك بشأن الخيارات المناسبة.", "Your request will be securely saved so the Basma Mostaqbal team can contact you about suitable options.")}</p>
        <button type="submit" disabled={submitting} className="mt-6 flex min-h-12 w-full items-center justify-center bg-[#101C32] px-6 text-sm font-semibold text-white transition hover:bg-[#1C304C] disabled:cursor-wait disabled:opacity-60">{submitting ? t("جارٍ إرسال الطلب...", "Submitting...") : t("إرسال مواصفات العقار", "Submit property requirements")} ↗</button>
        {submitError && <p role="alert" className="mt-3 border border-red-200 bg-red-50 p-3 text-xs leading-6 text-red-700">{submitError}</p>}
        {sent && <p role="status" className="mt-3 border border-[#D9E8D9] bg-[#F3FAF2] p-3 text-xs leading-6 text-[#285B34]">{t("تم استلام طلبك بنجاح! سيتواصل معك فريقنا قريبًا.", "Your request was received successfully. Our team will contact you soon.")}</p>}
      </form>
    </section>
  </main><Footer/></div>;
}
