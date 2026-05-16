"use client";

import { useEffect, useRef, useState } from "react";
import { FlagState } from "@/lib/types";
import { useAuth } from "@/lib/AuthContext";

export default function FlagMenu({
  sessionId,
  size = "sm",
}: {
  sessionId: string;
  size?: "sm" | "md";
}) {
  const { sessionFlags, setSessionFlag } = useAuth();
  const current = sessionFlags[sessionId] ?? null;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  const apply = async (next: FlagState | null) => {
    setBusy(true);
    try {
      await setSessionFlag(sessionId, next);
      setOpen(false);
    } catch (err) {
      console.error("flag update failed", err);
    } finally {
      setBusy(false);
    }
  };

  const btnSize = size === "md" ? "w-9 h-9" : "w-7 h-7";

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        disabled={busy}
        aria-label="Flag actions"
        className={`${btnSize} inline-flex items-center justify-center rounded-md border border-[color:var(--border)] text-[color:var(--muted)] hover:text-[color:var(--foreground)] hover:border-[color:var(--border-strong)] bg-[color:var(--card)]`}
      >
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <circle cx="3" cy="8" r="1.4" />
          <circle cx="8" cy="8" r="1.4" />
          <circle cx="13" cy="8" r="1.4" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute right-0 mt-1 w-52 bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl shadow-lg py-1 z-30"
          onClick={(e) => e.stopPropagation()}
        >
          <MenuItem
            onClick={() => apply("consulted")}
            active={current === "consulted"}
            disabled={busy}
            icon="✓"
            label="Mark as consulted"
            hint="I&apos;ve discussed this with a clinician"
          />
          <MenuItem
            onClick={() => apply("dismissed")}
            active={current === "dismissed"}
            disabled={busy}
            icon="–"
            label="Mark as dismissed"
            hint="Not concerning, no action needed"
          />
          {current && (
            <>
              <div className="h-px bg-[color:var(--border)] my-1" />
              <MenuItem
                onClick={() => apply(null)}
                disabled={busy}
                icon="↺"
                label="Clear flag"
                tone="muted"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  onClick,
  active,
  disabled,
  icon,
  label,
  hint,
  tone,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  icon: string;
  label: string;
  hint?: string;
  tone?: "muted";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full text-left px-3 py-2 text-sm hover:bg-[color:var(--background)] disabled:opacity-50 flex items-start gap-2.5 ${
        tone === "muted" ? "text-[color:var(--muted)]" : ""
      }`}
    >
      <span
        className={`mt-0.5 inline-flex w-4 h-4 items-center justify-center rounded-full text-[10px] flex-shrink-0 ${
          active
            ? "bg-[color:var(--brand)] text-white"
            : "border border-[color:var(--border)]"
        }`}
      >
        {active ? "✓" : icon}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {hint && <span className="text-[11px] text-[color:var(--muted-2)]">{hint}</span>}
      </span>
    </button>
  );
}
