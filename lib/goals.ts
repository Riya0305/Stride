import { addDays, DAY_SHORT, dayKey, fromKey } from "./dates";

export type Category = "academic" | "personal";
export type Repeat = "once" | "daily" | "weekdays" | "custom";
export type Channel = "email" | "sms" | "none";
export type ThemeId = "navy" | "midnight" | "forest" | "graphite" | "plum" | "blossom" | "winter" | "aurora";
export type Ambient = "petals" | "snow" | "aurora";

export interface Goal {
  id: string;
  title: string;
  category: Category;
  repeat: Repeat;
  /** Days of the week (0 = Sunday) for a "custom" repeat. */
  days: number[];
  /** The goal's date for "once", or the first day it repeats from. */
  startDate: string;
  createdAt: string;
}

export interface Profile {
  name: string;
  major: string;
  career: string;
  channel: Channel;
  email: string;
  phone: string;
  remindAt: string;
}

export interface UserState {
  profile: Profile | null;
  goals: Goal[];
  /** Completed goal ids, by day key. */
  done: Record<string, string[]>;
  theme: ThemeId;
}

/** What friends get to see. Worked out on the person's own device so "today" is their today. */
export interface Summary {
  name: string;
  major: string;
  weekPoints: number;
  streak: number;
  todayKey: string;
  today: { title: string; category: Category; done: boolean }[];
}

export const EMPTY_STATE: UserState = { profile: null, goals: [], done: {}, theme: "navy" };

export const THEMES: { id: ThemeId; name: string; swatch: [string, string, string]; ambient?: Ambient }[] = [
  { id: "blossom", name: "Blossom", swatch: ["#FFF1F4", "#B8406B", "#FF8FB1"], ambient: "petals" },
  { id: "winter", name: "First Snow", swatch: ["#EAF2FA", "#1B3A5C", "#5FB3E8"], ambient: "snow" },
  { id: "aurora", name: "Aurora", swatch: ["#070B1A", "#EAF0FF", "#5EF2C2"], ambient: "aurora" },
  { id: "navy", name: "Navy & Cream", swatch: ["#F5F1E8", "#14234F", "#6C8CFF"] },
  { id: "midnight", name: "Midnight", swatch: ["#0A1124", "#F5F1E8", "#8FA2FF"] },
  { id: "forest", name: "Forest", swatch: ["#F2F1EA", "#1E3A2C", "#7DB487"] },
  { id: "graphite", name: "Graphite", swatch: ["#F1F1EF", "#18181B", "#FF6B3D"] },
  { id: "plum", name: "Plum", swatch: ["#FAF3EE", "#3A1F48", "#F08C6A"] },
];

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function isDue(goal: Goal, key: string): boolean {
  if (key < goal.startDate) return false;
  const dow = fromKey(key).getDay();
  switch (goal.repeat) {
    case "once":
      return key === goal.startDate;
    case "daily":
      return true;
    case "weekdays":
      return dow > 0 && dow < 6;
    case "custom":
      return goal.days.includes(dow);
  }
}

/** The next day (from tomorrow on, up to two weeks out) this goal is due, or null. */
export function nextDue(goal: Goal, after: string): string | null {
  for (let i = 1; i <= 14; i++) {
    const k = dayKey(addDays(fromKey(after), i));
    if (isDue(goal, k)) return k;
  }
  return null;
}

export function repeatLabel(goal: Goal): string {
  switch (goal.repeat) {
    case "once":
      return goal.startDate === dayKey() ? "Today only" : `Once · ${fromKey(goal.startDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
    case "daily":
      return "Every day";
    case "weekdays":
      return "Weekdays";
    case "custom":
      return [...goal.days].sort().map((d) => DAY_SHORT[d]).join(" · ") || "No days picked";
  }
}
