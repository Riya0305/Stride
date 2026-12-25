"use client";

import { useEffect, useRef, useState } from "react";
import type { Reaction } from "@/lib/social-types";
import { Avatar } from "./Leaderboard";

const LINE: Record<Reaction["kind"], (r: Reaction) => string> = {
  fire: () => "sent you 🔥",
  clap: (r) => (r.text ? r.text : "is proud of you 👏"),
  muscle: (r) => (r.text ? r.text : "says you got this 💪"),
  nudge: () => "nudged you 👀 go check something off",
  challenge: (r) => r.text ?? "started a challenge",
};

/** Pops up new cheers and nudges, then marks them seen. */
export function Inbox({ inbox, onSeen }: { inbox: Reaction[] | undefined; onSeen: () => void }) {
  const [shown, setShown] = useState<Reaction[]>([]);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    const fresh = (inbox ?? []).filter((r) => !r.seen && !handled.current.has(r.id)).slice(0, 4);
    if (!fresh.length) return;
    fresh.forEach((r) => handled.current.add(r.id));
    setShown((s) => [...fresh, ...s].slice(0, 4));
    onSeen();
  }, [inbox, onSeen]);

  useEffect(() => {
    if (!shown.length) return;
    const t = setTimeout(() => setShown([]), 6000);
    return () => clearTimeout(t);
  }, [shown]);

  if (!shown.length) return null;
  return (
    <div className="inbox">
      {shown.map((r) => (
        <div key={r.id} className={`inbox-item ${r.kind}`} onClick={() => setShown((s) => s.filter((x) => x.id !== r.id))}>
          <Avatar name={r.fromName} size={36} />
          <div>
            <b>{r.fromName}</b> {LINE[r.kind](r)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Recent cheers as a list, for the Home page. */
export function RecentCheers({ inbox }: { inbox: Reaction[] }) {
  const recent = inbox.slice(0, 4);
  if (!recent.length) return null;
  return (
    <div className="grid" style={{ gap: 8 }}>
      {recent.map((r) => (
        <div key={r.id} className="row" style={{ gap: 10, fontSize: 14 }}>
          <Avatar name={r.fromName} size={28} />
          <span className="clip">
            <b>{r.fromName}</b> {LINE[r.kind](r)}
          </span>
        </div>
      ))}
    </div>
  );
}
