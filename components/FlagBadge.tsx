import { FlagState } from "@/lib/types";

export default function FlagBadge({ state, size = "sm" }: { state: FlagState; size?: "sm" | "md" }) {
  const isConsulted = state === "consulted";
  const px = size === "md" ? "px-2.5 py-1" : "px-2 py-0.5";
  const text = size === "md" ? "text-xs" : "text-[11px]";
  const styles = isConsulted
    ? "bg-[color:var(--brand-soft)] text-[color:var(--brand-ink)] border-[color:var(--brand)]/30"
    : "bg-[color:var(--background)] text-[color:var(--muted)] border-[color:var(--border-strong)]";

  return (
    <span
      className={`inline-flex items-center gap-1 ${px} ${text} rounded-full border font-medium whitespace-nowrap ${styles}`}
    >
      {isConsulted ? (
        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
          <path d="M5 8.5 2.5 6l-.7.7L5 9.9l5.5-5.5-.7-.7z" />
        </svg>
      ) : (
        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
          <path d="M2.5 6h7v1h-7z" />
        </svg>
      )}
      {isConsulted ? "Consulted" : "Dismissed"}
    </span>
  );
}
