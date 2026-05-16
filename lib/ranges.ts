export type RangeStatus = "low" | "normal" | "high" | "unknown";

export function hrStatus(bpm: number | undefined): RangeStatus {
  if (bpm == null || !Number.isFinite(bpm)) return "unknown";
  if (bpm < 60) return "low";
  if (bpm > 100) return "high";
  return "normal";
}

export function hrPhrase(bpm: number | undefined): string {
  const s = hrStatus(bpm);
  if (s === "low") return "below the typical 60–100 bpm range";
  if (s === "high") return "above the typical 60–100 bpm range";
  if (s === "normal") return "within the typical 60–100 bpm range";
  return "no reading";
}

export const GLOSSARY: Record<string, string> = {
  "Average heart rate":
    "Average beats per minute during the recording. Resting adult range is 60–100 bpm.",
  "Heartbeats counted":
    "Total R-peaks detected in the recording — each one is one heartbeat.",
  "Recording length":
    "How long the IC-3 was actively recording during this session.",
  "Irregular beats":
    "Beats whose timing deviated from a steady rhythm. A small number is normal.",
  "On-pace beats":
    "Percentage of beats whose interval was within the expected steady range.",
  "Faster beats":
    "Percentage of beats that came sooner than expected — short RR interval.",
  "Slower beats":
    "Percentage of beats that came later than expected — long RR interval.",
};
