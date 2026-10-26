import { useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useI18n } from "../i18n/I18nContext";
import { Send, ShieldCheck, Settings2 } from "lucide-react";

const platforms = ["Facebook", "Instagram", "WhatsApp", "Telegram"] as const;
type Platform = (typeof platforms)[number];

export default function AdminSocialPublishingPage() {
  const { direction, t } = useI18n();
  const [selected, setSelected] = useState<Platform[]>(["Facebook", "Instagram", "WhatsApp", "Telegram"]);
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [contentUrl, setContentUrl] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(() => sessionStorage.getItem("basma_admin_token") || "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function toggle(platform: Platform) {
    setSelected((current) => current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform]);
  }

  async function signIn() {
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("تعذر تسجيل دخول الأدمن.", "Admin sign-in failed."));
      sessionStorage.setItem("basma_admin_token", result.token); setToken(result.token); setPassword("");
      setStatus(t("تم تسجيل الدخول كأدمن.", "Signed in as admin."));
    } catch (error) { setStatus(error instanceof Error ? error.message : t("تعذر تسجيل الدخول.", "Sign-in failed.")); }
    finally { setBusy(false); }
  }

  function signOut() { sessionStorage.removeItem("basma_admin_token"); setToken(""); setStatus(t("تم تسجيل الخروج.", "Signed out.")); }

  async function publish() {
    if (!caption.trim()) {
      setStatus(t("اكتب نص المنشور أولًا.", "Enter a post caption first."));
      return;
    }
    if (!selected.length) {
      setStatus(t("اختر منصة واحدة على الأقل.", "Select at least one platform."));
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/social/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ platforms: selected, caption, imageUrl, contentUrl }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || t("خدمة النشر غير متصلة. يلزم إعداد الخادم ومفاتيح API الرسمية.", "Publishing service is not connected. Configure the server and official API credentials."));
      setStatus(result.message || t("تم إرسال طلب النشر للخادم.", "Publishing request sent to the server."));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t("تعذر إرسال المنشور.", "Could not submit the post."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir={direction} className="min-h-screen bg-[#F7F7FB] text-[#171441]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-10 md:py-14">
        <div className="rounded-2xl bg-[#171441] p-6 text-white md:p-9">
          <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10"><Send size={24}/></span><div><p className="text-sm text-[#C9C6FF]">BASMA SMART SHARE</p><h1 className="mt-1 text-2xl font-bold md:text-3xl">{t("لوحة النشر على السوشيال ميديا", "Social publishing dashboard")}</h1></div></div>
          <p className="mt-4 max-w-3xl leading-7 text-white/80">{t("جهّز منشورًا موحدًا للعقارات والمشروعات وأرسله إلى خدمة النشر المتصلة بحسابات الشركة.", "Prepare one post for properties and projects and submit it to the publishing service connected to your business accounts.")}</p>
        </div>

        {!token ? <section className="mt-6 max-w-xl rounded-2xl border border-[#E5E4F0] bg-white p-5 md:p-7">
          <h2 className="text-lg font-bold">{t("دخول الأدمن فقط", "Admin-only sign in")}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t("بيانات الدخول تُراجع على الخادم. إنشاء حساب أدمن واحد يتم من إعدادات الباك إند.", "Credentials are verified by the server. The single admin account is configured on the backend.")}</p>
          <label className="mt-4 block text-sm font-semibold">{t("اسم المستخدم", "Username")}</label>
          <input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-3" />
          <label className="mt-4 block text-sm font-semibold">{t("كلمة المرور", "Password")}</label>
          <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-3" />
          <button type="button" disabled={busy || !username || !password} onClick={() => void signIn()} className="mt-5 w-full rounded-xl bg-[#29245F] px-5 py-4 font-bold text-white disabled:opacity-60">{busy ? t("جارٍ التحقق...", "Verifying...") : t("دخول لوحة النشر", "Sign in")}</button>
          {status && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">{status}</p>}
        </section> : <>
        <div className="mt-4 flex justify-end"><button type="button" onClick={signOut} className="rounded-lg border border-[#29245F] px-4 py-2 text-sm font-semibold text-[#29245F]">{t("تسجيل الخروج", "Sign out")}</button></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.75fr]">
          <section className="rounded-2xl border border-[#E5E4F0] bg-white p-5 md:p-7">
            <h2 className="text-lg font-bold">{t("محتوى المنشور", "Post content")}</h2>
            <label className="mt-5 block text-sm font-semibold">{t("نص المنشور", "Caption")}</label>
            <textarea value={caption} onChange={(event) => setCaption(event.target.value)} rows={7} placeholder={t("اكتب وصف العقار أو المشروع هنا...", "Write the property or project description...")} className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm leading-7 outline-none focus:border-[#29245F]" />
            <label className="mt-4 block text-sm font-semibold">{t("رابط الصورة العامة", "Public image URL")}</label>
            <input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} type="url" placeholder="https://..." className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#29245F]" />
            <label className="mt-4 block text-sm font-semibold">{t("رابط صفحة العقار أو المشروع", "Property or project page URL")}</label>
            <input value={contentUrl} onChange={(event) => setContentUrl(event.target.value)} type="url" placeholder="https://your-domain.com/..." className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#29245F]" />
          </section>

          <section className="rounded-2xl border border-[#E5E4F0] bg-white p-5 md:p-7">
            <div className="flex items-center gap-2"><Settings2 size={20}/><h2 className="text-lg font-bold">{t("منصات النشر", "Publishing platforms")}</h2></div>
            <div className="mt-4 space-y-3">
              {platforms.map((platform) => <label key={platform} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3"><input type="checkbox" checked={selected.includes(platform)} onChange={() => toggle(platform)} className="h-4 w-4 accent-[#29245F]"/><span className="font-semibold">{platform}</span><span className="ms-auto text-xs text-slate-500">{t("يتطلب ربط الحساب", "Account connection required")}</span></label>)}
            </div>
            <div className="mt-5 rounded-xl bg-[#C9C6FF]/20 p-4 text-sm leading-6 text-[#29245F]"><ShieldCheck size={20} className="mb-2"/><p>{t("الأمان: لا تضع Access Tokens أو أسرار API في الواجهة الأمامية. يجب حفظها في الخادم كمتغيرات بيئة وربط كل منصة رسميًا.", "Security: never place access tokens or API secrets in the frontend. Store them as server environment variables and connect each platform through its official API.")}</p></div>
            <button type="button" onClick={() => void publish()} disabled={busy} className="mt-5 w-full rounded-xl bg-[#29245F] px-5 py-4 font-bold text-white transition hover:bg-[#171441] disabled:cursor-wait disabled:opacity-60">{busy ? t("جارٍ الإرسال...", "Submitting...") : t("نشر تلقائي عبر الخادم", "Publish via connected server")}</button>
            {status && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">{status}</p>}
          </section>
        </div>
        </>}
        <p className="mt-5 text-sm leading-7 text-slate-500">{t("تنبيه: هذه الواجهة جاهزة لإرسال الطلب إلى /api/social/publish، لكن النشر الحقيقي لن يعمل قبل إنشاء خدمة الخادم وإضافة بيانات اعتماد Meta/Telegram المناسبة. WhatsApp Business API ليس بديلًا عن مشاركة WhatsApp العادية.", "Note: this interface submits to /api/social/publish, but real publishing requires a backend service and valid Meta/Telegram credentials. WhatsApp Business API differs from ordinary WhatsApp sharing.")}</p>
      </main>
      <Footer />
    </div>
  );
}
