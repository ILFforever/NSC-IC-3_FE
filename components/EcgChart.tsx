"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EcgPoint } from "@/lib/parseEcg";

type View = { start: number; end: number } | null;

export default function EcgChart({ points }: { points: EcgPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const padding = useRef({ L: 10, R: 10, T: 14, B: 22 });
  const [showPeaks, setShowPeaks] = useState(true);
  const [view, setView] = useState<View>(null);
  const [hover, setHover] = useState<{ x: number; idx: number } | null>(null);
  const [drag, setDrag] = useState<{ startX: number; currentX: number } | null>(null);

  const tMin = points[0]?.t ?? 0;
  const tMax = points[points.length - 1]?.t ?? 1;
  const viewStart = view?.start ?? tMin;
  const viewEnd = view?.end ?? tMax;

  const visibleSlice = useMemo(() => {
    if (points.length === 0) return { points: [] as EcgPoint[], firstIdx: 0 };
    if (!view) return { points, firstIdx: 0 };
    let lo = 0;
    let hi = points.length - 1;
    while (lo < hi && points[lo].t < view.start) lo++;
    while (hi > lo && points[hi].t > view.end) hi--;
    return { points: points.slice(lo, hi + 1), firstIdx: lo };
  }, [points, view]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || points.length === 0) return;

    const dpr = window.devicePixelRatio || 1;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;
      const { L: padL, R: padR, T: padT, B: padB } = padding.current;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      ctx.clearRect(0, 0, w, h);

      const slice = visibleSlice.points;
      if (slice.length === 0) return;

      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of slice) {
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const rangeY = Math.max(1, maxY - minY);
      const padY = rangeY * 0.15;
      minY -= padY;
      maxY += padY;
      const denomY = maxY - minY;

      const rangeT = Math.max(1, viewEnd - viewStart);
      const durationSec = rangeT / 1000;

      const xAt = (t: number) => padL + ((t - viewStart) / rangeT) * plotW;
      const yAt = (y: number) => padT + plotH - ((y - minY) / denomY) * plotH;

      const cs = getComputedStyle(document.documentElement);
      const gridColor = cs.getPropertyValue("--border").trim() || "#e4e7ec";
      const traceColor = cs.getPropertyValue("--brand").trim() || "#0d7a6f";
      const peakColor = cs.getPropertyValue("--caution").trim() || "#b54708";
      const textColor = cs.getPropertyValue("--muted-2").trim() || "#8b95a4";
      const fgColor = cs.getPropertyValue("--foreground").trim() || "#0f172a";

      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.4;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (i * plotH) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }

      const tickStepSec = niceTickStep(durationSec);
      ctx.font = "11px var(--font-inter), system-ui";
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const firstTick = Math.ceil((viewStart / 1000) / tickStepSec) * tickStepSec;
      for (let s = firstTick; s * 1000 <= viewEnd; s += tickStepSec) {
        const x = xAt(s * 1000);
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillText(formatSeconds(s), x, padT + plotH + 5);
      }

      ctx.globalAlpha = 1;
      ctx.strokeStyle = traceColor;
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < slice.length; i++) {
        const x = xAt(slice[i].t);
        const y = yAt(slice[i].y);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (showPeaks) {
        ctx.fillStyle = peakColor;
        ctx.globalAlpha = 0.9;
        for (const p of slice) {
          if (!p.peak) continue;
          const x = xAt(p.t);
          const y = yAt(p.y);
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (drag) {
        const x1 = Math.min(drag.startX, drag.currentX);
        const x2 = Math.max(drag.startX, drag.currentX);
        ctx.fillStyle = traceColor;
        ctx.globalAlpha = 0.12;
        ctx.fillRect(x1, padT, x2 - x1, plotH);
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = traceColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, padT);
        ctx.lineTo(x1, padT + plotH);
        ctx.moveTo(x2, padT);
        ctx.lineTo(x2, padT + plotH);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (hover) {
        ctx.strokeStyle = fgColor;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.35;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hover.x, padT);
        ctx.lineTo(hover.x, padT + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        const hp = slice[hover.idx];
        if (hp) {
          const px = xAt(hp.t);
          const py = yAt(hp.y);
          ctx.fillStyle = hp.peak ? peakColor : traceColor;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "white";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [points, showPeaks, view, hover, drag, visibleSlice, viewStart, viewEnd]);

  if (points.length === 0) return null;

  const visiblePeakCount = visibleSlice.points.reduce((n, p) => n + (p.peak ? 1 : 0), 0);
  const totalDurationSec = (tMax - tMin) / 1000;
  const viewDurationSec = (viewEnd - viewStart) / 1000;
  const isZoomed = view !== null;

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const { L, R } = padding.current;
    const plotW = rect.width - L - R;
    if (x < L || x > L - 0 + plotW) {
      setHover(null);
      return;
    }
    const slice = visibleSlice.points;
    if (slice.length === 0) return;
    const tAtX = viewStart + ((x - L) / plotW) * (viewEnd - viewStart);
    let lo = 0;
    let hi = slice.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (slice[mid].t < tAtX) lo = mid + 1;
      else hi = mid;
    }
    let nearest = lo;
    if (lo > 0 && Math.abs(slice[lo - 1].t - tAtX) < Math.abs(slice[lo].t - tAtX)) nearest = lo - 1;
    setHover({ x, idx: nearest });
    if (drag) setDrag({ ...drag, currentX: x });
  };

  const onMouseLeave = () => {
    setHover(null);
    setDrag(null);
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setDrag({ startX: x, currentX: x });
  };

  const onMouseUp = () => {
    if (!drag) return;
    const container = containerRef.current;
    if (!container) {
      setDrag(null);
      return;
    }
    const rect = container.getBoundingClientRect();
    const { L, R } = padding.current;
    const plotW = rect.width - L - R;
    const x1 = Math.max(L, Math.min(drag.startX, drag.currentX));
    const x2 = Math.min(L + plotW, Math.max(drag.startX, drag.currentX));
    if (x2 - x1 < 6) {
      setDrag(null);
      return;
    }
    const t1 = viewStart + ((x1 - L) / plotW) * (viewEnd - viewStart);
    const t2 = viewStart + ((x2 - L) / plotW) * (viewEnd - viewStart);
    setView({ start: t1, end: t2 });
    setDrag(null);
    setHover(null);
  };

  const onDoubleClick = () => setView(null);

  const hoveredPoint = hover ? visibleSlice.points[hover.idx] : null;
  const hoverTooltip =
    hoveredPoint && containerRef.current
      ? renderTooltip(hover!.x, hoveredPoint, tMin, containerRef.current.getBoundingClientRect().width)
      : null;

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="h-56 bg-[color:var(--background)] border border-[color:var(--border)] rounded-xl overflow-hidden relative cursor-crosshair select-none"
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onDoubleClick={onDoubleClick}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
        {hoverTooltip}
        {isZoomed && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setView(null);
            }}
            className="absolute top-2 right-2 text-[11px] px-2 py-1 rounded-md bg-[color:var(--card)] border border-[color:var(--border)] text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[color:var(--border-strong)]"
          >
            Reset zoom
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[color:var(--muted)]">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[color:var(--brand)] rounded-full" />
            ECG signal
          </span>
          {visiblePeakCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--caution)]" />
              {visiblePeakCount} R-peak{visiblePeakCount === 1 ? "" : "s"}
            </span>
          )}
          <span>·</span>
          <span>
            {isZoomed ? (
              <>
                Showing {formatSeconds(viewDurationSec)} of {formatSeconds(totalDurationSec)}
              </>
            ) : (
              <>{formatSeconds(totalDurationSec)} total</>
            )}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[color:var(--muted-2)] hidden sm:inline">
            Drag to zoom · double-click to reset
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showPeaks}
              onChange={(e) => setShowPeaks(e.target.checked)}
              className="accent-[color:var(--brand)]"
            />
            R-peaks
          </label>
        </div>
      </div>
    </div>
  );
}

function renderTooltip(x: number, p: EcgPoint, tMin: number, width: number) {
  const flipLeft = x > width - 130;
  const style: React.CSSProperties = {
    left: flipLeft ? undefined : x + 10,
    right: flipLeft ? width - x + 10 : undefined,
    top: 10,
  };
  const elapsedMs = p.t - tMin;
  return (
    <div
      className="absolute pointer-events-none bg-[color:var(--card)] border border-[color:var(--border)] rounded-lg shadow-md px-3 py-2 text-xs min-w-[110px]"
      style={style}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[color:var(--muted)]">Time</span>
        <span className="font-mono">{formatTimeMs(elapsedMs)}</span>
      </div>
      <div className="flex items-center justify-between gap-3 mt-1">
        <span className="text-[color:var(--muted)]">Amplitude</span>
        <span className="font-mono">{p.y.toFixed(0)}</span>
      </div>
      {p.peak && (
        <div className="mt-1.5 pt-1.5 border-t border-[color:var(--border)] text-[color:var(--caution)] font-medium">
          R-peak
        </div>
      )}
    </div>
  );
}

function niceTickStep(durationSec: number): number {
  const targetTicks = 6;
  const rough = durationSec / targetTicks;
  const candidates = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  for (const c of candidates) if (c >= rough) return c;
  return 600;
}

function formatSeconds(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return r === 0 ? `${m}m` : `${m}m ${r}s`;
}

function formatTimeMs(ms: number): string {
  const totalSec = ms / 1000;
  const m = Math.floor(totalSec / 60);
  const s = totalSec - m * 60;
  return m > 0 ? `${m}:${s.toFixed(1).padStart(4, "0")}` : `${s.toFixed(2)}s`;
}
