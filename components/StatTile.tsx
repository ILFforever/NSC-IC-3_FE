import { GLOSSARY } from "@/lib/ranges";

export default function StatTile({
  label,
  value,
  unit,
  hint,
  tone,
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  tone?: "ok" | "notice" | "caution" | "alert";
}) {
  const toneText =
    tone === "ok"
      ? "text-[color:var(--ok)]"
      : tone === "notice"
        ? "text-[color:var(--notice)]"
        : tone === "caution"
          ? "text-[color:var(--caution)]"
          : tone === "alert"
            ? "text-[color:var(--alert)]"
            : "";

  const glossary = GLOSSARY[label];
  return (
    <div
      className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl px-4 py-3.5"
      title={glossary}
    >
      <div className="text-[13px] text-[color:var(--muted)] font-medium">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`text-2xl font-semibold tracking-tight ${toneText}`}>{value}</span>
        {unit && <span className="text-sm text-[color:var(--muted)]">{unit}</span>}
      </div>
      {hint && <div className="text-xs text-[color:var(--muted-2)] mt-1.5">{hint}</div>}
    </div>
  );
}
