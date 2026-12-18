"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./auth";
import { dayKey } from "./dates";
import { EMPTY_STATE, newId, type Goal, type Profile, type ThemeId, type UserState } from "./goals";
import { summarize } from "./stats";

export * from "./goals";

const KEY = "stride:v1";
const THEME_KEY = "stride:theme";

export type SyncStatus = "saved" | "saving" | "offline";

interface Store extends UserState {
  ready: boolean;
  sync: SyncStatus;
  saveProfile: (p: Profile) => void;
  addGoal: (g: Omit<Goal, "id" | "createdAt">) => void;
  updateGoal: (g: Goal) => void;
  deleteGoal: (id: string) => void;
  toggle: (goalId: string, key?: string) => void;
  setTheme: (t: ThemeId) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

function clean(raw: unknown, theme: ThemeId): UserState {
  const s = (raw ?? {}) as Partial<UserState>;
  return {
    profile: s.profile ?? null,
    goals: Array.isArray(s.goals) ? s.goals : [],
    done: s.done && typeof s.done === "object" ? s.done : {},
    theme: s.theme ?? theme,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { email: phone } = useAuth();
  const [state, setState] = useState<UserState>(EMPTY_STATE);
  /** Whose data is loaded; saving waits until it matches. */
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncStatus>("saved");
  const ready = phone !== null && loadedFor === phone;
  const skipNextSave = useRef(true);

  useEffect(() => {
    const lastTheme = (localStorage.getItem(THEME_KEY) as ThemeId | null) ?? "navy";
    setLoadedFor(null);
    if (!phone) {
      setState({ ...EMPTY_STATE, theme: lastTheme });
      return;
    }
    let cancelled = false;
    let local: string | null = localStorage.getItem(`${KEY}:${phone}`);
    if (!local && localStorage.getItem(KEY)) {
      // data saved before sign-in existed goes to the first number that signs in
      local = localStorage.getItem(KEY);
      localStorage.removeItem(KEY);
    }
    let cached: UserState = { ...EMPTY_STATE, theme: lastTheme };
    try {
      if (local) cached = clean(JSON.parse(local), lastTheme);
    } catch {}

    fetch("/api/state")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { state: UserState | null }) => {
        if (cancelled) return;
        // the server copy wins; if there isn't one yet, this device's copy gets uploaded
        skipNextSave.current = Boolean(d.state);
        setState(d.state ? clean(d.state, lastTheme) : cached);
        setSync("saved");
        setLoadedFor(phone);
      })
      .catch(() => {
        if (cancelled) return;
        skipNextSave.current = true;
        setState(cached);
        setSync("offline");
        setLoadedFor(phone);
      });
    return () => {
      cancelled = true;
    };
  }, [phone]);

  // save: right away on this device, and to the server after a short pause
  useEffect(() => {
    if (!phone || loadedFor !== phone) return;
    localStorage.setItem(`${KEY}:${phone}`, JSON.stringify(state));
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSync("saving");
    const t = setTimeout(() => {
      fetch("/api/state", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ state, summary: summarize(state) }),
      })
        .then((r) => setSync(r.ok ? "saved" : "offline"))
        .catch(() => setSync("offline"));
    }, 700);
    return () => clearTimeout(t);
  }, [state, phone, loadedFor]);

  // keep friends' view of "today" fresh when the day rolls over or the tab comes back
  useEffect(() => {
    if (!ready) return;
    let last = dayKey();
    const onFocus = () => {
      if (dayKey() !== last) {
        last = dayKey();
        setState((s) => ({ ...s }));
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [ready]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    localStorage.setItem(THEME_KEY, state.theme);
  }, [state.theme]);

  const update = useCallback((fn: (s: UserState) => UserState) => setState(fn), []);

  const store = useMemo<Store>(
    () => ({
      ...state,
      ready,
      sync,
      saveProfile: (profile) => update((s) => ({ ...s, profile })),
      addGoal: (g) => update((s) => ({ ...s, goals: [...s.goals, { ...g, id: newId(), createdAt: new Date().toISOString() }] })),
      updateGoal: (g) => update((s) => ({ ...s, goals: s.goals.map((x) => (x.id === g.id ? g : x)) })),
      deleteGoal: (id) => update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
      toggle: (goalId, key = dayKey()) =>
        update((s) => {
          const list = s.done[key] ?? [];
          const next = list.includes(goalId) ? list.filter((x) => x !== goalId) : [...list, goalId];
          return { ...s, done: { ...s.done, [key]: next } };
        }),
      setTheme: (theme) => update((s) => ({ ...s, theme })),
      reset: () => update((s) => ({ ...EMPTY_STATE, theme: s.theme })),
    }),
    [state, ready, sync, update],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
