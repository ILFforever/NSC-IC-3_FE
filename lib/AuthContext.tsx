"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  onSnapshot,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { FlagState } from "./types";

type AuthState = {
  user: User | null;
  profileId: string | null;
  sessionFlags: Record<string, FlagState>;
  loading: boolean;
  setProfileId: (id: string) => Promise<void>;
  setSessionFlag: (sessionId: string, state: FlagState | null) => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  user: null,
  profileId: null,
  sessionFlags: {},
  loading: true,
  setProfileId: async () => {},
  setSessionFlag: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profileId, setProfileIdState] = useState<string | null>(null);
  const [sessionFlags, setSessionFlags] = useState<Record<string, FlagState>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }
      setUser(u);
      if (u) {
        const ref = doc(db, "users", u.uid);
        const snap = await getDoc(ref);
        const data = snap.exists() ? snap.data() : null;
        setProfileIdState((data?.profileId as string | undefined) ?? null);
        setSessionFlags((data?.sessionFlags as Record<string, FlagState>) ?? {});
        unsubUserDoc = onSnapshot(ref, (d) => {
          const v = d.data();
          setProfileIdState((v?.profileId as string | undefined) ?? null);
          setSessionFlags((v?.sessionFlags as Record<string, FlagState>) ?? {});
        });
      } else {
        setProfileIdState(null);
        setSessionFlags({});
      }
      setLoading(false);
    });

    return () => {
      if (unsubUserDoc) unsubUserDoc();
      unsub();
    };
  }, []);

  const setProfileId = useCallback(
    async (id: string) => {
      if (!user) throw new Error("Not signed in");
      await setDoc(doc(db, "users", user.uid), { profileId: id }, { merge: true });
      setProfileIdState(id);
    },
    [user],
  );

  const setSessionFlag = useCallback(
    async (sessionId: string, state: FlagState | null) => {
      if (!user) throw new Error("Not signed in");
      const ref = doc(db, "users", user.uid);
      if (state === null) {
        try {
          await updateDoc(ref, { [`sessionFlags.${sessionId}`]: deleteField() });
        } catch {
          await setDoc(ref, {}, { merge: true });
        }
        setSessionFlags((prev) => {
          const next = { ...prev };
          delete next[sessionId];
          return next;
        });
      } else {
        await setDoc(
          ref,
          { sessionFlags: { [sessionId]: state } },
          { merge: true },
        );
        setSessionFlags((prev) => ({ ...prev, [sessionId]: state }));
      }
    },
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, profileId, sessionFlags, loading, setProfileId, setSessionFlag }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
