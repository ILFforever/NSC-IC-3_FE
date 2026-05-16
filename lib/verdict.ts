import { Session } from "./types";

export type VerdictTone = "ok" | "notice" | "caution" | "alert";

export type Verdict = {
  label: string;
  tone: VerdictTone;
  message: string;
};

const MESSAGES: Record<VerdictTone, string> = {
  ok: "Your heart rhythm looks steady in this recording.",
  notice: "A few signs that your body could use more rest. Not urgent.",
  caution: "Some patterns the AI flagged for review — worth showing a clinician.",
  alert: "Significant irregularities detected. Please follow up with a doctor.",
};

const CLASS_MAP: Record<string, { label: string; tone: VerdictTone }> = {
  ok: { label: "All clear", tone: "ok" },
  normal: { label: "All clear", tone: "ok" },
  "get more rest": { label: "Rest recommended", tone: "notice" },
  rest: { label: "Rest recommended", tone: "notice" },
  "see doctor": { label: "Needs review", tone: "caution" },
  "consult doctor": { label: "Needs review", tone: "caution" },
  afib: { label: "AFib detected", tone: "alert" },
  "atrial fibrillation": { label: "AFib detected", tone: "alert" },
};

export function classifyVerdict(s: Session): Verdict {
  const raw = (s.ai_class ?? "").trim().toLowerCase();
  const hit = raw && CLASS_MAP[raw];
  if (hit) return { ...hit, message: MESSAGES[hit.tone] };

  if (raw) {
    let tone: VerdictTone = "notice";
    if (raw.includes("afib") || raw.includes("danger")) tone = "alert";
    else if (raw.includes("doctor")) tone = "caution";
    else if (raw.includes("rest")) tone = "notice";
    return { label: s.ai_class!, tone, message: MESSAGES[tone] };
  }

  const danger = (s.dangerous_fast_RR_percent ?? 0) + (s.dangerous_slow_RR_percent ?? 0);
  if (danger > 10) return { label: "High variability", tone: "caution", message: MESSAGES.caution };
  if (
    (s.anomaly ?? 0) > 10 ||
    (s.faster_RR_interval_percent ?? 0) + (s.slower_RR_interval_percent ?? 0) > 20
  )
    return { label: "Mild variability", tone: "notice", message: MESSAGES.notice };
  return { label: "All clear", tone: "ok", message: MESSAGES.ok };
}

export function toneStyles(tone: VerdictTone): {
  text: string;
  bg: string;
  border: string;
  ring: string;
} {
  switch (tone) {
    case "ok":
      return {
        text: "text-[color:var(--ok)]",
        bg: "bg-[color:var(--ok-soft)]",
        border: "border-[color:var(--ok)]/25",
        ring: "ring-[color:var(--ok)]/30",
      };
    case "notice":
      return {
        text: "text-[color:var(--notice)]",
        bg: "bg-[color:var(--notice-soft)]",
        border: "border-[color:var(--notice)]/25",
        ring: "ring-[color:var(--notice)]/30",
      };
    case "caution":
      return {
        text: "text-[color:var(--caution)]",
        bg: "bg-[color:var(--caution-soft)]",
        border: "border-[color:var(--caution)]/30",
        ring: "ring-[color:var(--caution)]/30",
      };
    case "alert":
      return {
        text: "text-[color:var(--alert)]",
        bg: "bg-[color:var(--alert-soft)]",
        border: "border-[color:var(--alert)]/30",
        ring: "ring-[color:var(--alert)]/30",
      };
  }
}
