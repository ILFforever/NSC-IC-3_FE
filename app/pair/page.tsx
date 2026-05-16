"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

export default function PairPage() {
  const router = useRouter();
  const { user, profileId, loading, setProfileId } = useAuth();
  const [available, setAvailable] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    (async () => {
      try {
        const snap = await getDocs(collection(db, "Profiles"));
        setAvailable(snap.docs.map((d) => d.id));
      } catch {
        // ignore — typing still allowed
      }
    })();
  }, [user, loading, router]);

  const handlePick = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await setProfileId(id);
      router.push("/sessions");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't link that profile.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim()) handlePick(input.trim());
  };

  return (
    <div className="max-w-md mx-auto py-12 sm:py-16">
      <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-7 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight">
          {profileId ? "Switch your linked profile" : "Link your IC-3 profile"}
        </h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          {profileId ? (
            <>
              You&apos;re currently linked to{" "}
              <span className="font-mono text-[color:var(--brand-ink)] bg-[color:var(--brand-soft)] px-1.5 py-0.5 rounded">
                {profileId}
              </span>
              . Choose another profile to view a different IC-3 device.
            </>
          ) : (
            <>The profile ID is the short code shown on your IC-3 device when it boots.</>
          )}
        </p>

        {available.length > 0 && (
          <div className="mt-6">
            <div className="text-xs font-medium text-[color:var(--muted)] mb-2">
              Profiles found on this account
            </div>
            <div className="flex flex-wrap gap-2">
              {available.map((id) => (
                <button
                  key={id}
                  onClick={() => handlePick(id)}
                  disabled={busy || id === profileId}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    id === profileId
                      ? "border-[color:var(--brand)] bg-[color:var(--brand-soft)] text-[color:var(--brand-ink)]"
                      : "border-[color:var(--border)] hover:border-[color:var(--brand)] hover:text-[color:var(--brand-ink)]"
                  }`}
                >
                  <span className="font-mono">{id}</span>
                  {id === profileId && <span className="ml-1.5 text-[10px]">current</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[color:var(--muted)]">
              Or enter a profile ID manually
            </span>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. HAM"
              className="px-3 py-2 text-sm font-mono rounded-lg border border-[color:var(--border)] bg-[color:var(--background)] focus:outline-none focus:border-[color:var(--brand)] focus:ring-2 focus:ring-[color:var(--brand)]/15 transition-shadow"
            />
          </label>
          {error && (
            <div className="text-sm text-[color:var(--caution)] bg-[color:var(--caution-soft)] border border-[color:var(--caution)]/25 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="bg-[color:var(--brand)] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[color:var(--brand-ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {busy ? "Linking…" : "Link this profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
