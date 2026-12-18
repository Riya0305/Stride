import { addDays, DAY_SHORT, dayKey } from "./dates";
import { isDue, type Category, type Goal, type Summary, type UserState } from "./goals";

export interface DayStat {
  key: string;
  label: string;
  due: number;
  done: number;
}

export function dayStat(goals: Goal[], done: Record<string, string[]>, key: string, label = ""): DayStat {
  const dueGoals = goals.filter((g) => isDue(g, key));
  const doneIds = new Set(done[key] ?? []);
  return { key, label, due: dueGoals.length, done: dueGoals.filter((g) => doneIds.has(g.id)).length };
}

export function lastDays(goals: Goal[], done: Record<string, string[]>, n: number): DayStat[] {
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = addDays(today, i - (n - 1));
    return dayStat(goals, done, dayKey(d), DAY_SHORT[d.getDay()]);
  });
}

/** Days in a row where every goal due was finished. Today only adds once it's complete. */
export function streak(goals: Goal[], done: Record<string, string[]>): number {
  let count = 0;
  const today = new Date();
  for (let i = 0; i < 366; i++) {
    const s = dayStat(goals, done, dayKey(addDays(today, -i)));
    if (s.due === 0) continue;
    if (s.done === s.due) count++;
    else if (i === 0) continue;
    else break;
  }
  return count;
}

export function bestStreak(goals: Goal[], done: Record<string, string[]>): number {
  let best = 0;
  let run = 0;
  const today = new Date();
  for (let i = 365; i >= 0; i--) {
    const s = dayStat(goals, done, dayKey(addDays(today, -i)));
    if (s.due === 0) continue;
    if (s.done === s.due) best = Math.max(best, ++run);
    else if (i !== 0) run = 0;
  }
  return best;
}

export function totalDone(done: Record<string, string[]>): number {
  return Object.values(done).reduce((n, ids) => n + ids.length, 0);
}

export const POINTS_PER_GOAL = 10;

export function weekPoints(goals: Goal[], done: Record<string, string[]>): number {
  return lastDays(goals, done, 7).reduce((n, d) => n + d.done, 0) * POINTS_PER_GOAL;
}

export function categorySplit(goals: Goal[], done: Record<string, string[]>, days = 30): Record<Category, number> {
  const out: Record<Category, number> = { academic: 0, personal: 0 };
  for (const d of lastDays(goals, done, days)) {
    for (const id of done[d.key] ?? []) {
      const g = goals.find((x) => x.id === id);
      if (g) out[g.category]++;
    }
  }
  return out;
}

export function summarize(s: UserState): Summary {
  const key = dayKey();
  const doneToday = new Set(s.done[key] ?? []);
  return {
    name: s.profile?.name ?? "",
    major: s.profile?.major ?? "",
    weekPoints: weekPoints(s.goals, s.done),
    streak: streak(s.goals, s.done),
    todayKey: key,
    today: s.goals.filter((g) => isDue(g, key)).map((g) => ({ title: g.title, category: g.category, done: doneToday.has(g.id) })),
  };
}
