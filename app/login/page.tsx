"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  AuthError,
} from "firebase/auth";
import Logo from "@/components/Logo";

function friendlyError(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as AuthError).code;
    if (code === "auth/invalid-credential" || code === "auth/wrong-password")
      return "That email and password don't match.";
    if (code === "auth/user-not-found") return "We don't have an account for that email.";
    if (code === "auth/email-already-in-use") return "That email is already registered. Try signing in instead.";
    if (code === "auth/weak-password") return "Use at least 6 characters.";
    if (code === "auth/invalid-email") return "That doesn't look like a valid email.";
    if (code === "auth/operation-not-allowed")
      return "Email sign-in isn't enabled on this project yet.";
  }
  return err instanceof Error ? err.message : "Something went wrong.";
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signin") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      router.push("/");
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto py-12 sm:py-16">
      <div className="flex items-center justify-center mb-6">
        <Logo className="w-16 h-7 text-[color:var(--brand)]" />
      </div>
      <div className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-2xl p-7 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === "signin" ? "Sign in" : "Create your account"}
        </h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          {mode === "signin"
            ? "Access your Intelligent Cardiac Care Companion recordings."
            : "Set up an account to link your IC-3 device."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <Field label="Email" type="email" required value={email} onChange={setEmail} placeholder="you@example.com" />
          <Field
            label="Password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={setPassword}
            placeholder="••••••••"
            hint={mode === "signup" ? "At least 6 characters." : undefined}
          />

          {error && (
            <div className="text-sm text-[color:var(--caution)] bg-[color:var(--caution-soft)] border border-[color:var(--caution)]/25 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="bg-[color:var(--brand)] text-white rounded-lg py-2.5 text-sm font-medium hover:bg-[color:var(--brand-ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[color:var(--border)] text-center">
          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
            }}
            className="text-sm text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
          >
            {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
      <p className="mt-5 text-center text-xs text-[color:var(--muted-2)]">
        Your password is handled by Firebase Authentication. We don&apos;t store it.
      </p>
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  onChange,
  ...rest
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-2 text-sm rounded-lg border border-[color:var(--border)] bg-[color:var(--background)] focus:outline-none focus:border-[color:var(--brand)] focus:ring-2 focus:ring-[color:var(--brand)]/15 transition-shadow"
      />
      {hint && <span className="text-xs text-[color:var(--muted-2)]">{hint}</span>}
    </label>
  );
}
