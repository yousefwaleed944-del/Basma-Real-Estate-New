type Props = { eyebrow?: string; title: string; description?: string; light?: boolean };

export default function SectionTitle({ eyebrow, title, description, light = false }: Props) {
  return (
    <div className="mb-7">
      {eyebrow && <p className={`mb-3 text-[10px] font-semibold tracking-[0.28em] ${light ? "text-[#C9C6FF]" : "text-[#29245F]"}`}>{eyebrow}</p>}
      <h2 className={`text-3xl font-medium leading-[1.35] tracking-tight sm:text-4xl md:text-[46px] ${light ? "text-white" : "text-[#171441]"}`}>{title}</h2>
      {description && <p className={`mt-4 max-w-2xl text-sm leading-8 md:text-base ${light ? "text-white/65" : "text-slate-600"}`}>{description}</p>}
    </div>
  );
}
