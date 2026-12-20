"use client";

import { createContext, useContext, useEffect, useState } from "react";

interface Auth {
  ready: boolean;
  email: string | null;
  signedIn: (email: string) => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { email: string | null }) => setEmail(d.email ?? null))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  return (
    <Ctx.Provider
      value={{
        ready,
        email,
        signedIn: setEmail,
        signOut: async () => {
          await fetch("/api/auth/signout", { method: "POST" });
          setEmail(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): Auth {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAuth must be used inside AuthProvider");
  return a;
}
