"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { listEcgFiles, getEcgFileText } from "@/lib/storagePaths";
import { parseEcg, downsample, EcgPoint } from "@/lib/parseEcg";
import EcgChart from "@/components/EcgChart";

export default function RawRecordingsPage() {
  const router = useRouter();
  const { user, profileId, loading } = useAuth();

  const [files, setFiles] = useState<string[]>([]);
  const [filesLoading, setFilesLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [points, setPoints] = useState<EcgPoint[]>([]);
  const [ecgLoading, setEcgLoading] = useState(false);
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
      setFilesLoading(true);
      try {
        const list = await listEcgFiles(profileId);
        setFiles(list);
      } finally {
        setFilesLoading(false);
      }
    })();
  }, [user, profileId, loading, router]);

  const load = async (name: string) => {
    if (!profileId) return;
    setEcgLoading(true);
    setError(null);
    setSelected(name);
    try {
      const text = await getEcgFileText(profileId, name);
      if (!text) {
        setError("Couldn't read this file. Storage rules may not allow your account.");
        setPoints([]);
        return;
      }
      const parsed = parseEcg(text);
      if (parsed.length === 0) {
        setError("File loaded but no samples could be parsed.");
        setPoints([]);
        return;
      }
      setPoints(downsample(parsed, 4000));
    } finally {
      setEcgLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-7">
      <header>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Raw recordings</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1.5 max-w-2xl">
          Raw ECG sample files saved by the IC-3 device. These aren&apos;t tied to a particular session — they&apos;re
          continuous recordings stored by sequence number. Pick one to plot its waveform.
        </p>
      </header>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-[color:var(--muted)]">
            {filesLoading
              ? "Loading files…"
              : files.length === 0
                ? "No recordings"
                : `${files.length} file${files.length === 1 ? "" : "s"} for profile ${profileId}`}
          </h2>
          {selected && (
            <button
              onClick={() => {
                setSelected(null);
                setPoints([]);
                setError(null);
              }}
              className="text-xs text-[color:var(--muted)] hover:text-[color:var(--foreground)] underline-offset-2 hover:underline"
            >
              Clear selection
            </button>
          )}
        </div>

        {filesLoading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-[color:var(--foreground)]/20 border-t-[color:var(--foreground)] rounded-full animate-spin" />
          </div>
        ) : files.length === 0 ? (
          <div className="text-sm text-[color:var(--muted)] bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl px-4 py-12 text-center">
            No raw recordings on the device.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {files.map((f) => (
              <button
                key={f}
                onClick={() => load(f)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] transition-colors ${
                  selected === f
                    ? "border-[color:var(--brand)] bg-[color:var(--brand-soft)] text-[color:var(--brand-ink)]"
                    : "border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--border-strong)] hover:text-[color:var(--foreground)]"
                }`}
              >
                <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
                  <path d="M2 1h5l3 3v7H2z" opacity="0.3" />
                  <path d="M2 1h5v3h3v7H2z" fillRule="evenodd" />
                </svg>
                <span className="font-mono">{f}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5 sm:p-6">
          <div className="flex items-end justify-between flex-wrap gap-3 mb-4">
            <div>
              <h2 className="text-sm font-medium">Waveform</h2>
              <p className="text-xs text-[color:var(--muted-2)] mt-1 font-mono">{selected}</p>
            </div>
          </div>
          {ecgLoading ? (
            <div className="h-56 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[color:var(--foreground)]/20 border-t-[color:var(--foreground)] rounded-full animate-spin" />
            </div>
          ) : points.length > 0 ? (
            <EcgChart points={points} />
          ) : (
            <div className="h-48 flex items-center justify-center text-sm text-[color:var(--muted)] border border-dashed border-[color:var(--border)] rounded-xl p-4 text-center">
              {error ? (
                <span className="text-[color:var(--caution)]">{error}</span>
              ) : (
                <span>Pick a file to plot.</span>
              )}
            </div>
          )}
        </section>
      )}

      <div>
        <Link
          href="/sessions"
          className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)] inline-flex items-center gap-1.5"
        >
          <span>←</span> Back to your recordings
        </Link>
      </div>
    </div>
  );
}
