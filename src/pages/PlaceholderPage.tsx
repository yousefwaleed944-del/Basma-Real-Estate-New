import { Link } from "react-router-dom";

type Props = {
  title: string;
  description: string;
};

export default function PlaceholderPage({ title, description }: Props) {
  return (
    <main dir="rtl" className="mx-auto min-h-[60vh] max-w-5xl px-5 py-24">
      <h1 className="text-4xl font-black text-slate-900">{title}</h1>
      <p className="mt-4 leading-8 text-slate-600">{description}</p>
      <Link to="/" className="mt-8 inline-block rounded-lg bg-slate-900 px-5 py-3 font-bold text-white">
        العودة للرئيسية
      </Link>
    </main>
  );
}
