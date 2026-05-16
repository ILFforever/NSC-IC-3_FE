"use client";

import { useRef, useState, useEffect } from "react";

type Pos = {
  xPx: number;
  yPx: number;
  xPct: number;
  yPct: number;
};

export default function ZoomableImage({
  src,
  alt,
  zoom = 2.6,
  panelWidth = 360,
  panelHeight,
}: {
  src: string;
  alt: string;
  zoom?: number;
  panelWidth?: number;
  panelHeight?: number;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const measure = () => {
      const r = img.getBoundingClientRect();
      setImgDims({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(img);
    return () => ro.disconnect();
  }, []);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = imgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPx = e.clientX - rect.left;
    const yPx = e.clientY - rect.top;
    if (xPx < 0 || yPx < 0 || xPx > rect.width || yPx > rect.height) {
      setPos(null);
      return;
    }
    setPos({
      xPx,
      yPx,
      xPct: (xPx / rect.width) * 100,
      yPct: (yPx / rect.height) * 100,
    });
  };

  const onLeave = () => setPos(null);

  const effectivePanelH =
    panelHeight ??
    (imgDims && imgDims.w > 0
      ? Math.max(160, Math.min(360, (panelWidth * imgDims.h) / imgDims.w))
      : 220);

  const wantLeft = pos && imgDims && pos.xPx > imgDims.w / 2;
  const verticalAnchor = pos && imgDims ? Math.min(imgDims.h - effectivePanelH / 2, Math.max(effectivePanelH / 2, pos.yPx)) : 0;

  return (
    <div
      ref={wrapRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative cursor-zoom-in"
    >
      <div className="bg-white rounded-lg overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className="block w-full h-auto select-none"
        />
        {pos && imgDims && (
          <div
            className="pointer-events-none absolute border border-[color:var(--brand)]/80 bg-[color:var(--brand)]/10 rounded-sm"
            style={{
              left: Math.max(0, pos.xPx - 18),
              top: 0,
              width: 36,
              height: imgDims.h,
            }}
          />
        )}
      </div>
      {pos && imgDims && (
        <div
          className="pointer-events-none absolute z-30 rounded-xl border border-[color:var(--border-strong)] shadow-2xl bg-white overflow-hidden"
          style={{
            width: panelWidth,
            height: effectivePanelH,
            top: verticalAnchor - effectivePanelH / 2,
            left: wantLeft ? undefined : Math.min(pos.xPx + 24, imgDims.w + 24),
            right: wantLeft ? Math.max(0, imgDims.w - pos.xPx + 24) : undefined,
            backgroundImage: `url(${src})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${imgDims.w * zoom}px ${imgDims.h * zoom}px`,
            backgroundPosition: `${clamp(-(pos.xPx * zoom - panelWidth / 2), -(imgDims.w * zoom - panelWidth), 0)}px ${clamp(-(pos.yPx * zoom - effectivePanelH / 2), -(imgDims.h * zoom - effectivePanelH), 0)}px`,
          }}
        >
          <div className="absolute bottom-1.5 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/70 text-white">
            {zoom}×
          </div>
        </div>
      )}
    </div>
  );
}

function clamp(v: number, min: number, max: number) {
  if (min > max) return min;
  return Math.max(min, Math.min(max, v));
}
