export type EcgPoint = { t: number; y: number; peak: boolean };

export function parseEcg(text: string): EcgPoint[] {
  const lines = text.split(/\r?\n/);
  const points: EcgPoint[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (i < 2) continue;
    const parts = line.split(",");
    if (parts.length < 3) continue;
    const t = Number(parts[1]);
    const y = Number(parts[2]);
    const peak = parts.length >= 4 ? Number(parts[3]) > 0 : false;
    if (Number.isFinite(t) && Number.isFinite(y)) points.push({ t, y, peak });
  }
  return points;
}

export function downsample(points: EcgPoint[], maxPoints: number): EcgPoint[] {
  if (points.length <= maxPoints) return points;
  const step = points.length / maxPoints;
  const out: EcgPoint[] = [];
  let lastIdx = -1;
  for (let i = 0; i < maxPoints; i++) {
    const startIdx = Math.floor(i * step);
    const endIdx = Math.floor((i + 1) * step);
    let peakInWindow = false;
    for (let j = Math.max(lastIdx + 1, startIdx); j < endIdx && j < points.length; j++) {
      if (points[j].peak) {
        peakInWindow = true;
        break;
      }
    }
    const base = points[startIdx];
    out.push({ ...base, peak: base.peak || peakInWindow });
    lastIdx = endIdx - 1;
  }
  return out;
}
