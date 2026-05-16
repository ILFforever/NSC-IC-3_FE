"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";

export default function Home() {
  const { user, profileId, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (!profileId) router.replace("/pair");
    else router.replace("/sessions");
  }, [user, profileId, loading, router]);

  return (
    <div className="flex flex-col items-center justify-center py-32 gap-3 text-[color:var(--muted)]">
      <div className="w-6 h-6 border-2 border-[color:var(--accent)] border-t-transparent rounded-full animate-spin" />
      <p className="text-sm">Loading…</p>
    </div>
  );
}
