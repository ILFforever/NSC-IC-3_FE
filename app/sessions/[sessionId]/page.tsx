"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { Session, parseSessionDate } from "@/lib/types";
import { sessionPeakPath, sessionAvgPeakPath, tryDownloadURL } from "@/lib/storagePaths";
import RrBreakdown from "@/components/RrBreakdown";
import VerdictHero from "@/components/VerdictHero";
import ZoomableImage from "@/components/ZoomableImage";
import FlagBadge from "@/components/FlagBadge";
import { classifyVerdict } from "@/lib/verdict";
import { FlagState } from "@/lib/types";

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const { user, profileId, loading } = useAuth();

  const [session, setSession] = useState<Session | null>(null);
  const [peakUrl, setPeakUrl] = useState<string | null>(null);
  const [avgPeakUrl, setAvgPeakUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!profileId) {
      router.replace("/pair");
      return;
    }

    (async () => {
      setBusy(true);
      setError(null);
      try {
        const snap = await getDoc(doc(db, "Profiles", profileId, "Data", sessionId));
        if (!snap.exists()) {
          setError("That recording isn't in your account.");
          return;
        }
        setSession({ id: snap.id, ...(snap.data() as object) } as Session);

        const [peak, avg] = await Promise.all([
          tryDownloadURL(sessionPeakPath(profileId, sessionId)),
          tryDownloadURL(sessionAvgPeakPath(profileId, sessionId)),
        ]);
        setPeakUrl(peak);
        setAvgPeakUrl(avg);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't load that recording.");
      } finally {
        setBusy(false);
      }
    })();
  }, [user, profileId, loading, sessionId, router]);

  if (loading || busy) {
    return <PageSpinner label="Loading recording…" />;
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="text-sm text-[color:var(--caution)] bg-[color:var(--caution-soft)] border border-[color:var(--caution)]/25 rounded-xl px-4 py-3">
          {error}
        </div>
        <Link
          href="/sessions"
          className="inline-block mt-4 text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
        >
          ← Back to recordings
        </Link>
      </div>
    );
  }

  if (!session) return null;

  const d = parseSessionDate(session.id);
  const v = classifyVerdict(session);
  const dateLabel = d
    ? d.toLocaleString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : session.id;

  return (
    <div className="flex flex-col gap-7">
      <div>
        <Link
          href="/sessions"
          className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)] inline-flex items-center gap-1.5"
        >
          <span>←</span> All recordings
        </Link>
        <div className="mt-3 flex items-start justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{dateLabel}</h1>
          <FlagActions sessionId={session.id} />
        </div>
      </div>

      <VerdictHero verdict={v} session={session} />

      <section>
        <h2 className="text-sm font-medium text-[color:var(--muted)] mb-3">How your beats were paced</h2>
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4">
          <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5 sm:p-6">
            <div className="grid grid-cols-3 gap-3">
              <BeatBreakdown
                label="On-pace"
                pct={session.normal_RR_interval_percent ?? 0}
                tone="ok"
              />
              <BeatBreakdown
                label="Slower"
                pct={session.slower_RR_interval_percent ?? 0}
                tone="notice"
              />
              <BeatBreakdown
                label="Faster"
                pct={session.faster_RR_interval_percent ?? 0}
                tone="notice"
              />
            </div>
            <p className="mt-4 text-xs text-[color:var(--muted-2)] leading-relaxed">
              Healthy hearts naturally speed up and slow down a bit. A high share of on-pace beats usually means a steady rhythm.
            </p>
          </div>

          <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5">
            <h3 className="text-sm font-medium mb-2">Beat distribution</h3>
            <RrBreakdown session={session} />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-[color:var(--muted)] mb-3">Full ECG trace</h2>
        <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5">
          <p className="text-xs text-[color:var(--muted-2)] mb-3">
            Detected R-peaks are marked on the trace. Hover over the image to zoom in.
          </p>
          {peakUrl ? (
            <ZoomableImage src={peakUrl} alt="ECG with detected peaks" zoom={3} />
          ) : (
            <Placeholder>ECG trace not available.</Placeholder>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-[color:var(--muted)] mb-3">Average beat shape</h2>
        <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-5 items-center">
          {avgPeakUrl ? (
            <div className="w-full sm:w-72 mx-auto sm:mx-0">
              <ZoomableImage src={avgPeakUrl} alt="Average beat" zoom={2.2} />
            </div>
          ) : (
            <Placeholder>Average beat shape not available.</Placeholder>
          )}
          <p className="text-sm text-[color:var(--muted)] leading-relaxed">
            This is a single &ldquo;representative&rdquo; heartbeat — the IC-3 averages every detected beat in
            this session to show the typical waveform shape. A clean P-QRS-T pattern suggests
            consistent conduction.
          </p>
        </div>
      </section>

      <details className="text-sm">
        <summary className="text-[color:var(--muted)] cursor-pointer select-none hover:text-[color:var(--foreground)]">
          Technical details
        </summary>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <Detail label="Recording ID" mono value={session.id} />
          <Detail label="AI class" value={session.ai_class ?? "—"} />
          <Detail label="On-pace %" value={(session.normal_RR_interval_percent ?? 0).toFixed(1)} />
          <Detail label="Slower %" value={(session.slower_RR_interval_percent ?? 0).toFixed(1)} />
          <Detail label="Faster %" value={(session.faster_RR_interval_percent ?? 0).toFixed(1)} />
          <Detail label="Dangerous slow %" value={(session.dangerous_slow_RR_percent ?? 0).toFixed(1)} />
          <Detail label="Dangerous fast %" value={(session.dangerous_fast_RR_percent ?? 0).toFixed(1)} />
          <Detail label="Anomaly count" value={String(session.anomaly ?? 0)} />
        </div>
      </details>
    </div>
  );
}

function BeatBreakdown({
  label,
  pct,
  tone,
}: {
  label: string;
  pct: number;
  tone: "ok" | "notice" | "caution";
}) {
  const color =
    tone === "ok"
      ? "var(--ok)"
      : tone === "notice"
        ? "var(--notice)"
        : "var(--caution)";
  return (
    <div>
      <div className="text-xs text-[color:var(--muted)]">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="text-2xl font-semibold tracking-tight" style={{ color }}>
          {pct.toFixed(0)}
        </span>
        <span className="text-sm text-[color:var(--muted)]">%</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-[color:var(--border)] overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function Frame({ title, caption, children }: { title: string; caption?: string; children: React.ReactNode }) {
  return (
    <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5">
      <h3 className="text-sm font-medium">{title}</h3>
      {caption && <p className="text-xs text-[color:var(--muted-2)] mt-1 mb-3">{caption}</p>}
      {!caption && <div className="mb-3" />}
      {children}
    </div>
  );
}

function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-48 flex items-center justify-center text-sm text-[color:var(--muted)] border border-dashed border-[color:var(--border)] rounded-lg">
      {children}
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[color:var(--muted-2)]">{label}</span>
      <span className={mono ? "font-mono text-[11px]" : ""}>{value}</span>
    </div>
  );
}

function PageSpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-32 gap-3 text-[color:var(--muted)]">
      <div className="w-6 h-6 border-2 border-[color:var(--foreground)]/20 border-t-[color:var(--foreground)] rounded-full animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

function FlagActions({ sessionId }: { sessionId: string }) {
  const { sessionFlags, setSessionFlag } = useAuth();
  const current = sessionFlags[sessionId] ?? null;
  const [busy, setBusy] = useState(false);

  const apply = async (next: FlagState | null) => {
    setBusy(true);
    try {
      await setSessionFlag(sessionId, next);
    } catch (err) {
      console.error("flag update failed", err);
    } finally {
      setBusy(false);
    }
  };

  if (current) {
    return (
      <div className="flex items-center gap-2">
        <FlagBadge state={current} size="md" />
        <button
          onClick={() => apply(null)}
          disabled={busy}
          className="text-xs text-[color:var(--muted)] hover:text-[color:var(--foreground)] underline-offset-2 hover:underline disabled:opacity-50"
        >
          Clear flag
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => apply("consulted")}
        disabled={busy}
        className="text-xs px-3 py-1.5 rounded-lg border border-[color:var(--brand)]/40 bg-[color:var(--brand-soft)] text-[color:var(--brand-ink)] font-medium hover:border-[color:var(--brand)] disabled:opacity-50"
      >
        Mark as consulted
      </button>
      <button
        onClick={() => apply("dismissed")}
        disabled={busy}
        className="text-xs px-3 py-1.5 rounded-lg border border-[color:var(--border)] text-[color:var(--muted)] font-medium hover:border-[color:var(--border-strong)] hover:text-[color:var(--foreground)] disabled:opacity-50"
      >
        Dismiss
      </button>
    </div>
  );
}
