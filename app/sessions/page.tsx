"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { Session, Profile, parseSessionDate, FlagState } from "@/lib/types";
import { classifyVerdict, toneStyles, VerdictTone } from "@/lib/verdict";
import SessionsSummary from "@/components/SessionsSummary";
import FlagMenu from "@/components/FlagMenu";
import FlagBadge from "@/components/FlagBadge";

type ToneFilter = VerdictTone | "all";
type FlagFilter = FlagState | "open" | "all";

const TONE_DOT: Record<VerdictTone, string> = {
  ok: "var(--ok)",
  notice: "var(--notice)",
  caution: "var(--caution)",
  alert: "var(--alert)",
};

const TONE_NAME: Record<VerdictTone, string> = {
  ok: "All clear",
  notice: "Rest",
  caution: "Needs review",
  alert: "Alert",
};

const FLAG_FILTER_NAME: Record<Exclude<FlagFilter, "all">, string> = {
  open: "Needs review",
  consulted: "Consulted",
  dismissed: "Dismissed",
};

export default function SessionsPage() {
  const router = useRouter();
  const { user, profileId, sessionFlags, loading } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toneFilter, setToneFilter] = useState<ToneFilter>("all");
  const [flagFilter, setFlagFilter] = useState<FlagFilter>("all");
  const [sortDesc, setSortDesc] = useState(true);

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
        const profSnap = await getDoc(doc(db, "Profiles", profileId));
        if (profSnap.exists()) setProfile({ id: profileId, ...(profSnap.data() as object) } as Profile);
        const dataSnap = await getDocs(collection(db, "Profiles", profileId, "Data"));
        const items: Session[] = dataSnap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as object) } as Session),
        );
        items.sort((a, b) => (a.id < b.id ? 1 : -1));
        setSessions(items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't load your recordings.");
      } finally {
        setBusy(false);
      }
    })();
  }, [user, profileId, loading, router]);

  const toneCounts = useMemo(() => {
    const c: Record<VerdictTone, number> = { ok: 0, notice: 0, caution: 0, alert: 0 };
    for (const s of sessions) c[classifyVerdict(s).tone] += 1;
    return c;
  }, [sessions]);

  const flagCounts = useMemo(() => {
    const c = { open: 0, consulted: 0, dismissed: 0 };
    for (const s of sessions) {
      const f = sessionFlags[s.id];
      if (f === "consulted") c.consulted += 1;
      else if (f === "dismissed") c.dismissed += 1;
      else c.open += 1;
    }
    return c;
  }, [sessions, sessionFlags]);

  const filtered = useMemo(() => {
    const out = sessions.filter((s) => {
      if (toneFilter !== "all" && classifyVerdict(s).tone !== toneFilter) return false;
      if (flagFilter !== "all") {
        const f = sessionFlags[s.id] ?? "open";
        if (f !== flagFilter) return false;
      }
      return true;
    });
    return sortDesc ? out : [...out].reverse();
  }, [sessions, sessionFlags, toneFilter, flagFilter, sortDesc]);

  const filtersActive = toneFilter !== "all" || flagFilter !== "all";

  if (loading || busy) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-[color:var(--muted)]">
        <div className="w-6 h-6 border-2 border-[color:var(--foreground)]/20 border-t-[color:var(--foreground)] rounded-full animate-spin" />
        <p className="text-sm">Loading your recordings…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Your recordings</h1>
          <p className="text-sm text-[color:var(--muted)] mt-1">
            {profile ? (
              <>
                Profile{" "}
                <span className="font-mono text-[color:var(--foreground)] bg-[color:var(--brand-soft)] text-[color:var(--brand-ink)] px-1.5 py-0.5 rounded">
                  {profile.id}
                </span>
                {profile.age != null && <> · age {profile.age}</>}
                {profile.bdate && <> · born {profile.bdate}</>}
              </>
            ) : (
              <>Profile {profileId}</>
            )}
          </p>
        </div>
      </header>

      {error && (
        <div className="text-sm text-[color:var(--caution)] bg-[color:var(--caution-soft)] border border-[color:var(--caution)]/25 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {sessions.length > 0 && <SessionsSummary sessions={sessions} sessionFlags={sessionFlags} />}

      {sessions.length === 0 && !error && (
        <div className="text-sm text-[color:var(--muted)] bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl px-4 py-16 text-center">
          No recordings yet for this profile.
        </div>
      )}

      {sessions.length > 0 && (
        <section>
          <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
            <h2 className="text-sm font-medium text-[color:var(--muted)]">
              {filtersActive
                ? `${filtered.length} of ${sessions.length} recordings`
                : `${sessions.length} recordings`}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSortDesc((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[color:var(--muted)] hover:text-[color:var(--foreground)] px-2.5 py-1 rounded-md border border-[color:var(--border)] hover:border-[color:var(--border-strong)]"
                title="Toggle sort order"
              >
                <svg viewBox="0 0 12 12" className="w-3 h-3" fill="currentColor">
                  {sortDesc ? (
                    <path d="M6 2v6.5L8.5 6l.7.7L6 9.9 2.8 6.7l.7-.7L6 8.5V2z" />
                  ) : (
                    <path d="M6 10V3.5L3.5 6l-.7-.7L6 2.1l3.2 3.2-.7.7L6 3.5V10z" />
                  )}
                </svg>
                {sortDesc ? "Newest first" : "Oldest first"}
              </button>
              {filtersActive && (
                <button
                  onClick={() => {
                    setToneFilter("all");
                    setFlagFilter("all");
                  }}
                  className="text-xs text-[color:var(--muted)] hover:text-[color:var(--foreground)] underline-offset-2 hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mb-4">
            {(Object.keys(TONE_NAME) as VerdictTone[]).map((t) => (
              <FilterPill
                key={t}
                active={toneFilter === t}
                label={TONE_NAME[t]}
                count={toneCounts[t]}
                tone={t}
                onClick={() => setToneFilter(toneFilter === t ? "all" : t)}
              />
            ))}
            <span className="mx-1 h-5 w-px bg-[color:var(--border)] hidden sm:inline-block" />
            {(Object.keys(FLAG_FILTER_NAME) as Exclude<FlagFilter, "all">[]).map((f) => (
              <FilterPill
                key={f}
                active={flagFilter === f}
                label={FLAG_FILTER_NAME[f]}
                count={flagCounts[f]}
                onClick={() => setFlagFilter(flagFilter === f ? "all" : f)}
              />
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="text-sm text-[color:var(--muted)] bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl px-4 py-12 text-center">
              No recordings match these filters.
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {filtered.map((s) => {
                const v = classifyVerdict(s);
                const ts = toneStyles(v.tone);
                const d = parseSessionDate(s.id);
                const flag = sessionFlags[s.id];
                const showVerdictBadge = !(flag && v.tone === "caution");
                return (
                  <li key={s.id}>
                    <div className="group block bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl hover:border-[color:var(--border-strong)] transition-colors">
                      <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 sm:gap-4 px-4 py-3.5">
                        <Link href={`/sessions/${s.id}`} className="contents">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: TONE_DOT[v.tone] }}
                            aria-hidden
                          />
                          <div className="min-w-0">
                            <div className="text-[15px] font-medium truncate">
                              {d
                                ? d.toLocaleString(undefined, {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })
                                : s.id}
                            </div>
                            <div className="text-xs text-[color:var(--muted-2)] mt-0.5 flex items-center gap-3">
                              <span>
                                <span className="font-medium text-[color:var(--muted)]">
                                  {Math.round(s.average_hr ?? 0)}
                                </span>{" "}
                                bpm
                              </span>
                              <span>·</span>
                              <span>{s.measure_time ? `${Math.round(s.measure_time)} min` : "—"}</span>
                              {(s.anomaly ?? 0) > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    <span className="font-medium text-[color:var(--muted)]">
                                      {s.anomaly}
                                    </span>{" "}
                                    irregular
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {flag && <FlagBadge state={flag} />}
                            {showVerdictBadge && (
                              <span
                                className={`text-xs px-2.5 py-1 rounded-full border ${ts.border} ${ts.bg} ${ts.text} font-medium whitespace-nowrap`}
                              >
                                {v.label}
                              </span>
                            )}
                          </div>
                        </Link>
                        <FlagMenu sessionId={s.id} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function FilterPill({
  active,
  label,
  count,
  tone,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  tone?: VerdictTone;
  onClick: () => void;
}) {
  const disabled = count === 0 && !active;
  const dot = tone ? TONE_DOT[tone] : null;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[12px] transition-colors ${
        active
          ? "border-[color:var(--foreground)] text-[color:var(--foreground)] bg-[color:var(--card)] shadow-[inset_0_0_0_1px_var(--foreground)]"
          : disabled
            ? "border-[color:var(--border)] text-[color:var(--muted-2)] cursor-not-allowed opacity-60"
            : "border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--border-strong)] hover:text-[color:var(--foreground)]"
      }`}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: dot }}
        />
      )}
      <span className={active ? "font-semibold" : ""}>{label}</span>
      <span className="text-[color:var(--muted-2)] tabular-nums">{count}</span>
      {active && (
        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 ml-0.5 opacity-60" fill="currentColor">
          <path d="m3 3 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )}
    </button>
  );
}
