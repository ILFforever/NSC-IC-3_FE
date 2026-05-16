import { Session } from "@/lib/types";
import { classifyVerdict } from "@/lib/verdict";

export default function SessionsSummary({
  sessions,
  sessionFlags = {},
}: {
  sessions: Session[];
  sessionFlags?: Record<string, string | undefined>;
}) {
  if (sessions.length === 0) return null;

  const reviewSessions = sessions.filter(
    (s) => sessionFlags[s.id] !== "consulted" && sessionFlags[s.id] !== "dismissed",
  );
  if (reviewSessions.length === 0) return null;

  const counts = { ok: 0, notice: 0, caution: 0, alert: 0 };
  for (const s of reviewSessions) counts[classifyVerdict(s).tone] += 1;

  const last = reviewSessions[0];
  const lastV = classifyVerdict(last);
  const flagged = counts.caution + counts.alert;

  return (
    <section className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-5 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-5 items-center">
        <div>
          <h2 className="text-sm font-medium text-[color:var(--muted)]">
            Summary across {reviewSessions.length} recording{reviewSessions.length === 1 ? "" : "s"} needing review
          </h2>
          <p className="mt-1 text-base sm:text-lg text-[color:var(--foreground)] leading-relaxed">
            {flagged === 0 ? (
              <>All <span className="font-semibold text-[color:var(--ok)]">{sessions.length}</span> recordings look steady.</>
            ) : (
              <>
                <span className="font-semibold text-[color:var(--caution)]">{flagged}</span> recording{flagged === 1 ? "" : "s"} flagged for review,{" "}
                <span className="font-semibold text-[color:var(--ok)]">{counts.ok}</span> look steady.
              </>
            )}
          </p>
          <p className="mt-2 text-xs text-[color:var(--muted-2)]">
            Most recent: {lastV.label.toLowerCase()}.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <div className="h-6 w-full rounded-md overflow-hidden flex border border-[color:var(--border)]">
            <Bar value={counts.ok} total={reviewSessions.length} color="var(--ok)" label="all clear" />
            <Bar value={counts.notice} total={reviewSessions.length} color="var(--notice)" label="rest" />
            <Bar value={counts.caution} total={reviewSessions.length} color="var(--caution)" label="needs review" />
            <Bar value={counts.alert} total={reviewSessions.length} color="var(--alert)" label="alert" />
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[color:var(--muted)]">
            <Legend dot="var(--ok)" label={`${counts.ok} clear`} />
            <Legend dot="var(--notice)" label={`${counts.notice} rest`} />
            <Legend dot="var(--caution)" label={`${counts.caution} review`} />
            {counts.alert > 0 && <Legend dot="var(--alert)" label={`${counts.alert} alert`} />}
          </div>
        </div>
      </div>
    </section>
  );
}

function Bar({
  value,
  total,
  color,
  label,
}: {
  value: number;
  total: number;
  color: string;
  label: string;
}) {
  if (value === 0) return null;
  const pct = (value / total) * 100;
  return (
    <div
      className="h-full flex items-center justify-center text-[10px] font-semibold text-white"
      style={{ width: `${pct}%`, backgroundColor: color }}
      title={`${value} ${label}`}
    >
      {pct > 8 ? value : ""}
    </div>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dot }} />
      {label}
    </span>
  );
}
