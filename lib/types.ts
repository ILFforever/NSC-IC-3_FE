export type Profile = {
  id: string;
  age?: number;
  bdate?: string;
};

export type FlagState = "consulted" | "dismissed";

export const FLAG_LABEL: Record<FlagState, string> = {
  consulted: "Consulted",
  dismissed: "Dismissed",
};

export type Session = {
  id: string;
  ai_class: string;
  anomaly: number;
  measure_time: number;
  average_hr: number;
  total_detected_R: number;
  normal_RR_interval: number;
  normal_RR_interval_percent: number;
  slower_RR_interval: number;
  slower_RR_interval_percent: number;
  faster_RR_interval: number;
  faster_RR_interval_percent: number;
  danger_slower_RR_interval: number;
  dangerous_slow_RR_percent: number;
  danger_faster_RR_interval: number;
  dangerous_fast_RR_percent: number;
  bdate?: string[];
};

export function parseSessionDate(id: string): Date | null {
  const m = id.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}
