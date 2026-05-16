"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import Logo from "./Logo";

export default function Nav() {
  const { user, profileId, loading } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const handleSignOut = async () => {
    await signOut(auth);
    router.push("/login");
  };

  return (
    <header className="border-b border-[color:var(--border)] bg-[color:var(--card)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="w-12 h-5 text-[color:var(--brand)]" />
          <span className="font-semibold tracking-tight text-[12px] sm:text-[15px] leading-tight max-w-[11rem] sm:max-w-none">
            Intelligent Cardiac Care Companion
          </span>
        </Link>

        <nav className="flex items-center gap-3 text-sm">
          {!loading && user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[color:var(--border)] hover:border-[color:var(--border-strong)] transition-colors"
              >
                {profileId && (
                  <span className="font-mono text-[12px] text-[color:var(--brand-ink)] bg-[color:var(--brand-soft)] px-1.5 py-0.5 rounded-md">
                    {profileId}
                  </span>
                )}
                <span className="text-[13px] text-[color:var(--muted)] max-w-[160px] truncate hidden sm:inline">
                  {user.email}
                </span>
                <svg viewBox="0 0 12 12" className="w-3 h-3 text-[color:var(--muted)]" fill="currentColor">
                  <path d="M6 8.5 1.5 4h9z" />
                </svg>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[color:var(--card)] border border-[color:var(--border)] rounded-xl shadow-lg py-1 z-10">
                  <Link
                    href="/sessions"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-[color:var(--background)]"
                  >
                    My recordings
                  </Link>
                  <Link
                    href="/raw"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-[color:var(--background)]"
                  >
                    Raw waveforms
                  </Link>
                  <div className="h-px bg-[color:var(--border)] my-1" />
                  <Link
                    href="/pair"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 text-sm hover:bg-[color:var(--background)]"
                  >
                    Change linked profile
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="block w-full text-left px-3 py-2 text-sm hover:bg-[color:var(--background)] text-[color:var(--muted)]"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
          {!loading && !user && (
            <Link
              href="/login"
              className="text-sm font-medium px-3 py-1.5 rounded-lg bg-[color:var(--brand)] text-white hover:bg-[color:var(--brand-ink)]"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
