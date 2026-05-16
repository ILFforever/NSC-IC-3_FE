import { Verdict, toneStyles } from "@/lib/verdict";
import { hrStatus } from "@/lib/ranges";
import { Session } from "@/lib/types";

export default function VerdictHero({
  verdict,
  session,
}: {
  verdict: Verdict;
  session: Session;
}) {
  const s = toneStyles(verdict.tone);
  const hr = Math.round(session.average_hr ?? 0);
  const hrLabel =
    hrStatus(hr) === "normal"
      ? "within typical range"
      : hrStatus(hr) === "low"
        ? "below typical range"
        : hrStatus(hr) === "high"
          ? "above typical range"
          : "no reading";

  return (
    <section
      className={`rounded-2xl border ${s.border} ${s.bg} px-5 py-5 sm:px-7 sm:py-6 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 lg:gap-8 items-stretch`}
    >
      <div className="flex flex-col gap-2.5 min-w-0">
        <div className="flex items-center gap-3">
          <span className={`relative inline-flex h-2.5 w-2.5 ${s.text} flex-shrink-0`}>
            <span className="absolute inline-flex h-full w-full rounded-full bg-current opacity-40 heartbeat" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-current" />
          </span>
          <h2 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${s.text}`}>
            {verdict.label}
          </h2>
        </div>
        <p className="text-sm sm:text-base text-[color:var(--foreground)]/85 max-w-xl leading-relaxed">
          {verdict.message}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:border-l lg:border-[color:var(--foreground)]/8 lg:pl-7">
        <HeroStat
          label="Heart rate"
          value={hr || "—"}
          unit="bpm"
          hint={hr ? hrLabel : undefined}
        />
        <HeroStat
          label="Heartbeats"
          value={(session.total_detected_R ?? 0).toLocaleString()}
        />
        <HeroStat
          label="Length"
          value={session.measure_time ? Math.round(session.measure_time) : "—"}
          unit={session.measure_time ? "min" : undefined}
        />
        <HeroStat
          label="Irregular"
          value={session.anomaly ?? 0}
          hint={(session.anomaly ?? 0) === 0 ? "none detected" : "beats off-rhythm"}
        />
      </div>
    </section>
  );
}

function HeroStat({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-[color:var(--muted)] font-medium">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="text-xl font-semibold tracking-tight">{value}</span>
        {unit && <span className="text-xs text-[color:var(--muted)]">{unit}</span>}
      </div>
      {hint && <div className="text-[11px] text-[color:var(--muted-2)] mt-0.5 truncate">{hint}</div>}
    </div>
  );
}
