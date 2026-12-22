"use client";

import { useState } from "react";
import { dayKey } from "@/lib/dates";
import { streak, weekPoints } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { REACTIONS, type FriendView, type ReactionKind } from "@/lib/social-types";
import { Icon } from "./Icon";

const COLORS = ["#6C8CFF", "#F08A5D", "#7DB487", "#E6B84F", "#B48CF0", "#5CC8C8"];

export function colorFor(name: string) {
  let h = 0;
  for (const c of name) h = (h + c.charCodeAt(0)) % COLORS.length;
  return COLORS[h];
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <div className="avatar" style={{ background: colorFor(name), width: size, height: size, borderRadius: size * 0.34, fontSize: size * 0.4 }}>
      {(name[0] ?? "?").toUpperCase()}
    </div>
  );
}

export interface Row {
  id: string;
  name: string;
  sub: string;
  points: number;
  streak: number;
  me?: boolean;
  friend?: FriendView;
}

/** Friends' "today" only counts if their last save was today. */
export function todayFor(f: FriendView) {
  return f.todayKey === dayKey() ? { done: f.todayDone, due: f.todayDue } : { done: 0, due: 0 };
}

export function useRows(friends: FriendView[] | undefined): Row[] {
  const { profile, goals, done } = useStore();
  const me: Row = { id: "me", name: profile?.name ?? "You", sub: profile?.major ?? "", points: weekPoints(goals, done), streak: streak(goals, done), me: true };
  const others: Row[] = (friends ?? []).map((f) => {
    const t = todayFor(f);
    return {
      id: f.id,
      name: f.name,
      sub: t.due ? `${t.done}/${t.due} today${f.buddy === "mutual" ? " · buddy" : ""}` : f.major,
      points: f.weekPoints,
      streak: f.streak,
      friend: f,
    };
  });
  return [me, ...others].sort((a, b) => b.points - a.points);
}

export function Leaderboard({
  friends,
  limit,
  onReact,
}: {
  friends: FriendView[] | undefined;
  limit?: number;
  onReact?: (to: string, kind: ReactionKind) => Promise<{ ok: boolean; error?: string }>;
}) {
  const rows = useRows(friends);
  const shown = limit ? rows.slice(0, limit) : rows;
  const [sent, setSent] = useState<Record<string, string>>({});

  async function react(id: string, kind: ReactionKind, label: string) {
    if (!onReact) return;
    setSent((s) => ({ ...s, [id]: "…" }));
    const r = await onReact(id, kind);
    setSent((s) => ({ ...s, [id]: r.ok ? label : r.error ?? "Couldn't send" }));
    setTimeout(() => setSent((s) => ({ ...s, [id]: "" })), 2200);
  }

  return (
    <div>
      {shown.map((r, i) => {
        const t = r.friend ? todayFor(r.friend) : null;
        const behind = t && t.due > 0 && t.done < t.due;
        return (
          <div key={r.id} className={`lb-row ${r.me ? "me" : ""}`}>
            <div className="rank">{i + 1}</div>
            <Avatar name={r.name} size={40} />
            <div style={{ minWidth: 0 }}>
              <div className="clip" style={{ fontWeight: 600 }}>
                {r.name}
                {r.me && " (you)"}
                {r.friend?.buddy === "mutual" && <span className="buddy-star" title="Accountability buddy">★</span>}
              </div>
              <div className="muted clip" style={{ fontSize: 13 }}>
                {sent[r.id] || r.sub}
              </div>
            </div>
            <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
              <div className="display" style={{ fontWeight: 700, fontSize: 18 }}>
                {r.points}
                <span className="muted" style={{ fontSize: 12, fontWeight: 500 }}> pts</span>
              </div>
              <div className="row muted" style={{ gap: 4, fontSize: 12, justifyContent: "flex-end" }}>
                <Icon name="flame" size={12} /> {r.streak}d
              </div>
            </div>
            {onReact && r.friend && (
              <div className="react-bar">
                {REACTIONS.map((x) => (
                  <button key={x.kind} title={x.label} onClick={() => react(r.id, x.kind, `Sent ${x.emoji}`)}>
                    {x.emoji}
                  </button>
                ))}
                {behind && (
                  <button className="nudge" onClick={() => react(r.id, "nudge", "Nudged 👀")} title="Remind them to check in">
                    Nudge
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
