
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  FileSpreadsheet,
  UploadCloud,
  Download,
  Images,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const TOKEN_KEY = "basma-admin-token";

type UnitRow = Record<string, unknown> & {
  code?: string;
  images?: string[];
  projectId?: string;
};

type ProjectOption = {
  id: string;
  name: string;
  city?: string;
  status?: string;
};

const columns = [
  "code",
  "title",
  "type",
  "purpose",
  "city",
  "address",
  "areaSqm",
  "price",
  "bedrooms",
  "bathrooms",
  "floor",
  "gardenSqm",
  "roofSqm",
  "downPayment",
  "installmentText",
  "finishing",
  "currency",
  "description",
  "available",
  "featured",
  "images",
  "installmentAmount",
  "installmentCount",
  "installmentFrequency",
  "installmentDurationMonths",
  "paymentSystem",
  "deliveryDate",
  "maintenanceFee",
  "garageFee",
  "clubFee",
  "contacts",
];

function boolValue(value: unknown, fallback = true) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;

  return ["true", "1", "yes", "نعم", "متاح"].includes(
    String(value).trim().toLowerCase()
  );
}

function cleanRow(row: Record<string, unknown>): UnitRow {
  const item: UnitRow = {};

  for (const key of columns) {
    const value = row[key];

    if (value === undefined || value === null || value === "") continue;

    if (
      [
        "areaSqm",
        "price",
        "bedrooms",
        "bathrooms",
        "floor",
        "gardenSqm",
        "roofSqm",
        "downPayment",
        "installmentAmount",
        "installmentCount",
        "installmentDurationMonths",
        "maintenanceFee",
        "garageFee",
        "clubFee",
      ].includes(key)
    ) {
      item[key] = Number(value);
    } else if (key === "available" || key === "featured") {
      item[key] = boolValue(value, key === "available");
    } else if (key === "images") {
      item.images = Array.isArray(value)
        ? value.map(String)
        : String(value)
            .split("|")
            .map((x) => x.trim())
            .filter(Boolean);
    } else if (key === "contacts") {
      try {
        const parsedContacts =
          typeof value === "string" ? JSON.parse(value) : value;

        if (!Array.isArray(parsedContacts)) {
          throw new Error("contacts must be a JSON array");
        }

        item.contacts = parsedContacts
          .filter(
            (contact: unknown) =>
              !!contact && typeof contact === "object" && !Array.isArray(contact)
          )
          .map((contact: Record<string, unknown>) => ({
            name: String(contact.name ?? "").trim(),
            phone: String(contact.phone ?? "").trim(),
            role: String(contact.role ?? contact.title ?? "").trim(),
            ...(contact.email
              ? { email: String(contact.email).trim() }
              : {}),
          }))
          .filter(
            (contact: { name: string; phone: string }) =>
              contact.name || contact.phone
          );
      } catch {
        throw new Error(
          "بيانات contacts غير صحيحة. اكتبها كقائمة JSON داخل خلية Excel."
        );
      }
    } else {
      item[key] = String(value).trim();
    }
  }

  item.type = item.type || "APARTMENT";
  item.purpose = String(item.purpose || "SALE").toUpperCase();
  item.city = item.city || "القاهرة الجديدة";
  item.available = item.available === undefined ? true : item.available;
  item.images = item.images || [];

  return item;
}

export default function AdminImportPage() {
  const [sheetFile, setSheetFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [items, setItems] = useState<UnitRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(true);

  const token = () => localStorage.getItem(TOKEN_KEY);

  const authHeaders = () => {
    const value = token();

    if (!value) {
      throw new Error("سجّل دخول الأدمن من جديد.");
    }

    return { Authorization: `Bearer ${value}` };
  };

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      try {
        const response = await fetch(
          `${API_BASE}/api/admin/projects?limit=100`,
          {
            headers: authHeaders(),
          }
        );

        const data = (await response.json().catch(() => ({}))) as {
          items?: ProjectOption[];
          message?: string;
        };

        if (!response.ok) {
          throw new Error(data.message || "تعذر تحميل قائمة المشروعات.");
        }

        if (active) {
          setProjects(Array.isArray(data.items) ? data.items : []);
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "تعذر تحميل المشروعات."
          );
        }
      } finally {
        if (active) setProjectsLoading(false);
      }
    }

    void loadProjects();

    return () => {
      active = false;
    };
  }, []);

  async function readSheet() {
    setError("");
    setMessage("");

    if (!sheetFile) {
      setError("اختار ملف Excel أو CSV الأول.");
      return;
    }

    try {
      // تحميل مكتبة Excel عند الحاجة فقط
      const XLSX = await import("xlsx");

      const buffer = await sheetFile.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const first = workbook.Sheets[workbook.SheetNames[0]];

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        first,
        { defval: "" }
      );

      if (!rows.length) {
        throw new Error("الملف لا يحتوي على صفوف بيانات.");
      }

      const parsed = rows.map(cleanRow);

      const missing = parsed.findIndex(
        (x) =>
          !x.title ||
          !x.code ||
          x.price === undefined ||
          x.areaSqm === undefined
      );

      if (missing >= 0) {
        throw new Error(
          `راجع الصف رقم ${missing + 2}: يجب وجود code وtitle وprice وareaSqm.`
        );
      }

      const invalidNumber = parsed.findIndex((x) =>
        [
          "areaSqm",
          "price",
          "bedrooms",
          "bathrooms",
          "floor",
          "gardenSqm",
          "roofSqm",
          "downPayment",
          "installmentAmount",
          "installmentCount",
          "maintenanceFee",
          "garageFee",
          "clubFee",
        ].some(
          (key) =>
            x[key] !== undefined &&
            (typeof x[key] !== "number" ||
              !Number.isFinite(x[key] as number) ||
              (x[key] as number) < 0)
        )
      );

      if (invalidNumber >= 0) {
        throw new Error(
          `راجع الصف رقم ${invalidNumber + 2}: الحقول الرقمية يجب أن تحتوي على أرقام صحيحة غير سالبة.`
        );
      }

      const duplicateCodes = parsed
        .map((x) => String(x.code))
        .filter((code, i, all) => all.indexOf(code) !== i);

      if (duplicateCodes.length) {
        throw new Error(
          `كود عقار مكرر داخل الملف: ${[...new Set(duplicateCodes)].join("، ")}`
        );
      }

      if (parsed.length > 100) {
        throw new Error("الحد الأقصى 100 عقار في العملية الواحدة.");
      }

      setItems(parsed);
      setSourceName(sheetFile.name);

      setMessage(
        `تمت قراءة ${parsed.length} عقار. راجع البيانات ثم ارفع الصور أو احفظ.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر قراءة الملف.");
    }
  }

  async function uploadImagesAndImport() {
    setError("");
    setMessage("");

    if (!selectedProjectId) {
      setError("اختار المشروع الذي تريد ربط الوحدات به أولًا.");
      return;
    }

    if (!items.length) {
      setError("ارفع ملف البيانات واقرأه أولًا.");
      return;
    }

    setBusy(true);

    try {
      const headers = authHeaders();
      const byCode = new Map<string, string[]>();

      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];

        const match = file.name.match(/^(.+?)__[^/]+\.(jpe?g|png|webp)$/i);

        if (!match) {
          throw new Error(
            `اسم الصورة غير صحيح: ${file.name}. استخدم CODE__1.jpg مثل BAS-001__1.jpg`
          );
        }

        const code = match[1].trim();

        const type =
          file.type ||
          (file.name.toLowerCase().endsWith(".png")
            ? "image/png"
            : file.name.toLowerCase().endsWith(".webp")
              ? "image/webp"
              : "image/jpeg");

        if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
          throw new Error(`صيغة غير مدعومة: ${file.name}`);
        }

        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`الصورة أكبر من 5 ميجابايت: ${file.name}`);
        }

        setMessage(
          `جارٍ رفع الصورة ${i + 1} من ${imageFiles.length}: ${file.name}`
        );

        const response = await fetch(
          `${API_BASE}/api/admin/storage/project-image`,
          {
            method: "POST",
            headers: { ...headers, "Content-Type": type },
            body: file,
          }
        );

        const data = (await response.json().catch(() => ({}))) as {
          url?: string;
          message?: string;
        };

        if (!response.ok || !data.url) {
          throw new Error(data.message || `فشل رفع الصورة ${file.name}`);
        }

        byCode.set(code, [...(byCode.get(code) || []), data.url]);
      }

      const finalItems = items.map((item) => ({
        ...item,
        projectId: selectedProjectId,
        images: [
          ...(Array.isArray(item.images) ? item.images : []),
          ...(byCode.get(String(item.code)) || []),
        ],
      }));

      const codes = new Set(finalItems.map((x) => String(x.code)));

      for (const code of byCode.keys()) {
        if (!codes.has(code)) {
          throw new Error(
            `لا يوجد عقار في ملف البيانات بالكود ${code}. الصور اترفعَت بالفعل، راجع الكود قبل إعادة الرفع.`
          );
        }
      }

      setMessage("جارٍ حفظ العقارات...");

      const response = await fetch(`${API_BASE}/api/admin/units/import`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceName: sourceName || "excel-csv-import",
          items: finalItems,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        imported?: number;
      };

      if (!response.ok) {
        throw new Error(data.message || "فشل حفظ العقارات.");
      }

      setMessage(
        data.message ||
          `تم حفظ ${data.imported ?? finalItems.length} عقار بنجاح.`
      );

      setItems(finalItems);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "حدث خطأ أثناء الاستيراد."
      );
    } finally {
      setBusy(false);
    }
  }

  async function exportCsv() {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/api/admin/units/export.csv`,
        {
          headers: authHeaders(),
        }
      );

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          message?: string;
        };

        throw new Error(
          data.message ||
            "تعذر تصدير البيانات. تأكد من تحديث ملف projects.cjs وإعادة تشغيل السيرفر."
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "basma-properties.csv";
      a.click();

      URL.revokeObjectURL(url);

      setMessage("تم تنزيل تقرير العقارات بصيغة CSV المتوافقة مع Excel.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل التصدير.");
    }
  }

  async function downloadTemplate() {
    try {
      setError("");
      setMessage("");

      // تحميل مكتبة Excel عند طلب تنزيل النموذج فقط
      const XLSX = await import("xlsx");

      const example = [
        {
          code: "BAS-001",
          title: "شقة للبيع",
          type: "APARTMENT",
          purpose: "SALE",
          city: "القاهرة الجديدة",
          address: "التجمع الخامس",
          areaSqm: 150,
          price: 3500000,
          bedrooms: 3,
          bathrooms: 2,
          floor: 2,
          downPayment: 500000,
          installmentText: "تقسيط 5 سنوات",
          finishing: "نصف تشطيب",
          currency: "EGP",
          description: "وصف العقار",
          available: true,
          featured: false,
          images: "",
          installmentAmount: 50000,
          installmentCount: 60,
          installmentFrequency: "MONTHLY",
          installmentDurationMonths: 72,
          paymentSystem: "installments",
          deliveryDate: "2028-11-11",
          maintenanceFee: 100000,
          garageFee: 80000,
          clubFee: 50000,
          contacts: JSON.stringify([
            {
              name: "اسم مسؤول التواصل",
              phone: "01000000000",
              role: "مبيعات",
            },
          ]),
        },
      ];

      const ws = XLSX.utils.json_to_sheet(example, { header: columns });
      const wb = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(wb, ws, "Properties");
      XLSX.writeFile(wb, "basma-properties-template.xlsx");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "تعذر إنشاء نموذج Excel."
      );
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#FFFFFF] px-4 py-8 text-[#071D49] sm:px-6"
    >
      <div className="mx-auto max-w-5xl">
        <Link
          to="/admin/units"
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#52657E]"
        >
          <ArrowRight size={16} />
          العودة لإدارة العقارات
        </Link>

        <header className="mb-7">
          <p className="text-sm font-semibold text-[#52657E]">
            BASMA MOSTAQBAL · ADMIN
          </p>

          <h1 className="mt-2 text-3xl font-black">
            استيراد وتصدير العقارات
          </h1>

          <p className="mt-3 leading-7 text-slate-600">
            ارفع بيانات العقارات من Excel أو CSV، وارفع الصور منفصلة باستخدام
            كود العقار لربطها تلقائيًا.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-4 flex gap-2 rounded-xl border border-[#DCE4ED] bg-white p-4 text-sm text-[#071D49]"
          >
            <CheckCircle2 size={18} />
            <span>{message}</span>
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <FileSpreadsheet size={20} />
            1. ملف البيانات
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            كل صف = عقار واحد. الأعمدة المطلوبة: code وtitle وprice وareaSqm.
            نزّل النموذج لتبدأ من ملف جاهز.
          </p>

          <label
            htmlFor="import-project"
            className="mt-4 block text-sm font-bold"
          >
            المشروع المراد ربط الوحدات به{" "}
            <span className="text-red-600">*</span>
          </label>

          <select
            id="import-project"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            disabled={projectsLoading || busy}
            className="mt-2 block w-full rounded-xl border border-[#DCE4ED] bg-white px-4 py-3 text-sm outline-none focus:border-[#071D49] disabled:opacity-60"
            required
          >
            <option value="">
              {projectsLoading ? "جارٍ تحميل المشروعات..." : "اختر المشروع"}
            </option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.city ? ` — ${project.city}` : ""}
              </option>
            ))}
          </select>

          {!projectsLoading && projects.length === 0 && (
            <p className="mt-2 text-xs text-red-600">
              لم يتم العثور على مشروعات. أضف مشروعًا أولًا أو تحقق من صلاحية
              الأدمن.
            </p>
          )}

          <input
            type="file"
            accept=".xlsx,.xls,.csv,text/csv"
            onChange={(e) => {
              setSheetFile(e.target.files?.[0] || null);
              setItems([]);
              setError("");
            }}
            className="mt-4 block w-full text-sm"
          />

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => void downloadTemplate()}
              type="button"
              disabled={busy}
              className="rounded-xl border border-[#DCE4ED] px-4 py-3 font-bold disabled:opacity-50"
            >
              تنزيل نموذج Excel
            </button>

            <button
              onClick={() => void readSheet()}
              type="button"
              disabled={!sheetFile || busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#071D49] px-5 py-3 font-bold text-white disabled:opacity-50"
            >
              <UploadCloud size={17} />
              قراءة ومعاينة الملف
            </button>
          </div>

          {items.length > 0 && (
            <p className="mt-3 text-sm font-bold">
              عدد العقارات الجاهزة للمراجعة: {items.length}
            </p>
          )}

          {items.length > 0 && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="p-2">الكود</th>
                    <th className="p-2">العقار</th>
                    <th className="p-2">المدينة</th>
                    <th className="p-2">السعر</th>
                  </tr>
                </thead>

                <tbody>
                  {items.slice(0, 8).map((item, i) => (
                    <tr
                      key={`${item.code}-${i}`}
                      className="border-b border-slate-100"
                    >
                      <td className="p-2">{String(item.code)}</td>
                      <td className="p-2">{String(item.title)}</td>
                      <td className="p-2">{String(item.city)}</td>
                      <td className="p-2">{String(item.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {items.length > 8 && (
                <p className="p-2 text-xs text-slate-500">
                  تظهر أول 8 عقارات للمعاينة فقط.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="mb-6 rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Images size={20} />
            2. الصور (اختياري)
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            سمِّ الصور بالكود ثم علامتين سفليتين ورقم الصورة:
            BAS-001__1.jpg وBAS-001__2.jpg. الصيغ JPG وPNG وWEBP، بحد أقصى 5
            ميجابايت للصورة.
          </p>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) =>
              setImageFiles(Array.from(e.target.files || []))
            }
            className="mt-4 block w-full text-sm"
          />

          <p className="mt-2 text-xs text-slate-500">
            تم اختيار {imageFiles.length} صورة. تُرفع الصور إلى Supabase قبل
            حفظ بيانات العقارات.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold">3. تنفيذ وتصدير</h2>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void uploadImagesAndImport()}
              disabled={
                busy ||
                !items.length ||
                !selectedProjectId ||
                projectsLoading
              }
              className="rounded-xl bg-[#071D49] px-6 py-3 font-bold text-white disabled:opacity-50"
            >
              {busy ? "جارٍ التنفيذ..." : "رفع الصور وحفظ العقارات"}
            </button>

            <button
              type="button"
              onClick={() => void exportCsv()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4ED] px-5 py-3 font-bold disabled:opacity-50"
            >
              <Download size={17} />
              تصدير العقارات CSV
            </button>
          </div>

          <p className="mt-3 text-sm text-slate-600">
            سيتم ربط كل الوحدات المستوردة بالمشروع المحدد أعلاه تلقائيًا.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            تنبيه: الاستيراد الحالي ينشئ عقارات جديدة ولا يحدّث العقارات
            الموجودة. تأكد من الأكواد قبل الحفظ. إذا فشل الحفظ بعد رفع الصور،
            لا تعِد رفع الصور قبل مراجعة النتيجة لتجنب الملفات المكررة.
          </p>
        </section>
      </div>
    </main>
  );
}
