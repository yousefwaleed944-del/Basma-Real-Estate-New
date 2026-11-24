import { Link, useNavigate } from "react-router-dom";
import { Building2, DoorOpen, Newspaper, Megaphone, Users, LogOut } from "lucide-react";

const sections = [
  { title: "إضافة وحدة عقارية", description: "أضف وحدة واربطها بمشروعها، مع بيانات السعر والمساحة والصور.", to: "/admin/units", icon: DoorOpen },
  { title: "إدارة المشروعات", description: "إضافة المشروعات وتعديل بياناتها وصورها وحالة النشر.", to: "/admin/projects", icon: Building2 },
  { title: "إدارة الأخبار", description: "أنشئ خبرًا بصورة غلاف وملخص وتفاصيل مقسمة إلى نصوص وصور.", to: "/admin/news", icon: Newspaper },
  { title: "مركز التسويق الرقمي", description: "إدارة المحتوى والنشر على المنصات، ومتابعة تحليلات الأداء ومصادر العملاء من مكان واحد.", to: "/admin/social-publishing", icon: Megaphone },
  { title: "مركز التسويق", description: "إدارة الحملات والمحتوى والجمهور والعروض والمكتبة التسويقية والأسئلة الشائعة.", to: "/admin/marketing-center", icon: Megaphone },
  { title: "طلبات العملاء", description: "مراجعة طلبات العملاء وحالات المتابعة.", to: "/admin/inquiries", icon: Users },
];
export default function AdminDashboardPage() {
  const navigate = useNavigate();
  function logout() { localStorage.removeItem("basma-admin-token"); navigate("/admin/login", { replace: true }); }
  return <main dir="rtl" className="min-h-screen bg-[#F7F7FB] px-4 py-8 text-[#171441] sm:px-6 lg:px-10">
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-br from-[#171441] to-[#29245F] p-6 text-white sm:p-8">
        <div><p className="text-sm font-semibold text-[#C9C6FF]">BASMA REAL ESTATE</p><h1 className="mt-2 text-3xl font-bold">لوحة تحكم بصمة المستقبل</h1><p className="mt-2 text-sm text-white/70">اختار القسم المطلوب؛ كل وظيفة لها صفحة مستقلة.</p></div>
        <button onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm hover:bg-white/10"><LogOut size={17}/> تسجيل الخروج</button>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{sections.map(({title,description,to,icon:Icon}) => <Link key={to} to={to} className="group rounded-2xl border border-[#E4E1F2] bg-white p-6 transition hover:-translate-y-1 hover:border-[#8D86D8] hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0EEFF] text-[#29245F]"><Icon size={23}/></span><h2 className="mt-5 text-xl font-bold">{title}</h2><p className="mt-2 text-sm leading-7 text-slate-500">{description}</p><span className="mt-5 inline-flex text-sm font-bold text-[#29245F]">فتح القسم ←</span></Link>)}</section>
    </div>
  </main>;
}
