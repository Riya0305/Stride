"use client";

import { useCallback, useEffect, useState } from "react";
import { dayKey } from "./dates";
import type { Metric, ReactionKind, SocialData } from "./social-types";

async function post(url: string, data: unknown): Promise<{ ok: boolean; error?: string; [k: string]: unknown }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    const json = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, ...json } : { ok: false, error: json.error ?? "Something went wrong." };
  } catch {
    return { ok: false, error: "Couldn't reach the server." };
  }
}

/** Friends, inbox and challenges, refreshed every 20 seconds while the page is open. */
export function useSocial() {
  const [data, setData] = useState<SocialData | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/social", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
      setError("");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't load friends.");
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), 20_000);
    return () => clearInterval(t);
  }, [refresh]);

  const act = useCallback(
    async (url: string, body: unknown) => {
      const r = await post(url, body);
      if (r.ok) refresh();
      return r;
    },
    [refresh],
  );

  const markSeen = useCallback(() => {
    post("/api/social/seen", {});
  }, []);

  return {
    data,
    error,
    refresh,
    react: (to: string, kind: ReactionKind) => act("/api/social/react", { to, kind }),
    setBuddy: (buddy: string | null) => act("/api/social/buddy", { buddy }),
    unfriend: (friend: string) => act("/api/social/unfriend", { friend }),
    markSeen,
    createChallenge: (c: { title: string; metric: Metric; target: number; days: number; members: string[] }) =>
      act("/api/challenges", { ...c, start: dayKey() }),
    leaveChallenge: (challenge: string) => act("/api/challenges/leave", { challenge }),
  };
}

export const acceptInvite = (code: string, name?: string) => post("/api/invite/accept", { code, name });
export const getInviteCode = () => post("/api/invite", {});
