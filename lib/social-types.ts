import type { Category } from "./goals";

export type ReactionKind = "fire" | "clap" | "muscle" | "nudge" | "challenge";

export const REACTIONS: { kind: Exclude<ReactionKind, "nudge" | "challenge">; emoji: string; label: string }[] = [
  { kind: "fire", emoji: "🔥", label: "On fire" },
  { kind: "clap", emoji: "👏", label: "Proud of you" },
  { kind: "muscle", emoji: "💪", label: "You got this" },
];

export interface Reaction {
  id: string;
  from: string;
  fromName: string;
  kind: ReactionKind;
  at: number;
  seen: boolean;
  text?: string;
}

export type Metric = "all" | Category;

export interface Challenge {
  id: string;
  title: string;
  metric: Metric;
  /** Goals each person needs to finish. */
  target: number;
  start: string;
  end: string;
  createdBy: string;
  members: string[];
}

export interface FriendView {
  id: string;
  name: string;
  major: string;
  weekPoints: number;
  streak: number;
  todayKey: string;
  todayDone: number;
  todayDue: number;
  /** "mutual" = buddies, "mine" = I picked them, "theirs" = they picked me. */
  buddy: "mutual" | "mine" | "theirs" | null;
  /** Their list for today, only shared between buddies. */
  today?: { title: string; category: Category; done: boolean }[];
}

export interface ChallengeView extends Challenge {
  people: { id: string; name: string; count: number; me: boolean }[];
}

export interface SocialData {
  me: string;
  friends: FriendView[];
  inbox: Reaction[];
  challenges: ChallengeView[];
}
