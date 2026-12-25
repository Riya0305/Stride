"use client";

import { useState } from "react";
import { fromKey, dayKey } from "@/lib/dates";
import type { ChallengeView, FriendView, Metric } from "@/lib/social-types";
import { Icon } from "./Icon";
import { Avatar, todayFor } from "./Leaderboard";

type Result = Promise<{ ok: boolean; error?: string }>;

/** Your accountability buddy: their list for today, or a way to pick one. */
export function BuddyCard({
  friends,
  onPick,
  onNudge,
  compact,
}: {
  friends: FriendView[];
  onPick?: (id: string | null) => Result;
  onNudge?: (id: string) => Result;
  compact?: boolean;
}) {
  const buddy = friends.find((f) => f.buddy === "mutual");
  const pending = friends.find((f) => f.buddy === "mine");
  const asking = friends.filter((f) => f.buddy === "theirs");
  const [note, setNote] = useState("");

  if (buddy) {
    const t = todayFor(buddy);
    const list = buddy.todayKey === dayKey() ? (buddy.today ?? []) : [];
    return (
      <div className="grid" style={{ gap: 14 }}>
        <div className="spread">
          <div className="row">
            <Avatar name={buddy.name} size={44} />
            <div>
              <div className="eyebrow">Your buddy</div>
              <div className="display" style={{ fontWeight: 700, fontSize: 20 }}>
                {buddy.name}
              </div>
            </div>
          </div>
          <div className="buddy-score">
            {t.done}/{t.due}
          </div>
        </div>
        {list.length === 0 ? (
          <div className="muted" style={{ fontSize: 14 }}>
            {buddy.name} hasn't checked in today yet.
          </div>
        ) : (
          <div className="grid" style={{ gap: 6 }}>
            {list.slice(0, compact ? 4 : 20).map((g, i) => (
              <div key={i} className={`buddy-goal ${g.done ? "done" : ""}`}>
                <span className="mini-check">{g.done && <Icon name="check" size={12} stroke={3} />}</span>
                <span className="clip">{g.title}</span>
              </div>
            ))}
            {compact && list.length > 4 && <div className="muted" style={{ fontSize: 13 }}>+{list.length - 4} more</div>}
          </div>
        )}
        {onNudge && t.done < t.due && (
          <button
            className="btn ghost small"
            style={{ justifySelf: "start" }}
            onClick={async () => {
              const r = await onNudge(buddy.id);
              setNote(r.ok ? `Nudged ${buddy.name} 👀` : r.error ?? "");
            }}
          >
            {note || `Nudge ${buddy.name}`}
          </button>
        )}
        {onPick && !compact && (
          <button className="link muted" style={{ justifySelf: "start", fontSize: 13 }} onClick={() => onPick(null)}>
            End buddy pairing
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div>
        <div className="eyebrow">Accountability buddy</div>
        <p className="muted" style={{ margin: "6px 0 0", fontSize: 14 }}>
          Pair up with one friend. You'll see each other's daily list and can nudge when someone's slipping.
        </p>
      </div>
      {asking.map((f) => (
        <div key={f.id} className="spread buddy-ask">
          <div className="row" style={{ gap: 10 }}>
            <Avatar name={f.name} size={34} />
            <span>
              <b>{f.name}</b> wants to be your buddy
            </span>
          </div>
          {onPick && (
            <button className="btn small" onClick={() => onPick(f.id)}>
              Accept
            </button>
          )}
        </div>
      ))}
      {pending && <div className="muted" style={{ fontSize: 14 }}>Waiting for {pending.name} to pick you back…</div>}
      {onPick && friends.length > 0 && (
        <div className="chips">
          {friends
            .filter((f) => f.buddy !== "theirs")
            .map((f) => (
              <button key={f.id} className={`chip ${f.buddy === "mine" ? "on" : ""}`} onClick={() => onPick(f.buddy === "mine" ? null : f.id)}>
                {f.name}
              </button>
            ))}
        </div>
      )}
      {friends.length === 0 && <div className="muted" style={{ fontSize: 14 }}>Invite a friend first, then pick them here.</div>}
    </div>
  );
}

const METRIC_LABEL: Record<Metric, string> = { all: "goals", academic: "academic goals", personal: "personal goals" };

export function ChallengeCard({ c, onLeave }: { c: ChallengeView; onLeave?: () => void }) {
  const today = dayKey();
  const over = today > c.end;
  const daysLeft = Math.round((fromKey(c.end).getTime() - fromKey(today).getTime()) / 86400000) + 1;
  const leader = c.people[0];
  return (
    <div className="challenge">
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <div className="display clip" style={{ fontWeight: 700, fontSize: 18 }}>
            {c.title}
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {c.target} {METRIC_LABEL[c.metric]} each ·{" "}
            {over ? `ended ${fromKey(c.end).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : today < c.start ? "starts soon" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
          </div>
        </div>
        {over && leader && <span className="tag personal">🏆 {leader.name}</span>}
      </div>
      <div className="grid" style={{ gap: 10, marginTop: 14 }}>
        {c.people.map((p) => {
          const pct = Math.min(1, p.count / c.target);
          return (
            <div key={p.id} className="ch-row">
              <span className="clip" style={{ fontWeight: p.me ? 700 : 500, fontSize: 14 }}>
                {p.name}
              </span>
              <span className="ch-bar">
                <span style={{ width: `${pct * 100}%`, background: p.me ? "var(--accent)" : "var(--brand)" }} />
              </span>
              <span className="muted" style={{ fontSize: 13, textAlign: "right" }}>
                {pct >= 1 ? "✓" : `${p.count}/${c.target}`}
              </span>
            </div>
          );
        })}
      </div>
      {onLeave && (
        <button className="link muted" style={{ fontSize: 12, marginTop: 12 }} onClick={onLeave}>
          Leave
        </button>
      )}
    </div>
  );
}

const IDEAS = [
  { title: "Finals grind week", metric: "academic" as Metric, target: 15, days: 7 },
  { title: "No zero days", metric: "all" as Metric, target: 7, days: 7 },
  { title: "Healthy habits", metric: "personal" as Metric, target: 10, days: 7 },
];

export function ChallengeForm({
  friends,
  onCreate,
  onDone,
}: {
  friends: FriendView[];
  onCreate: (c: { title: string; metric: Metric; target: number; days: number; members: string[] }) => Result;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState<Metric>("all");
  const [target, setTarget] = useState(10);
  const [days, setDays] = useState(7);
  const [members, setMembers] = useState<string[]>(friends.map((f) => f.id));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await onCreate({ title, metric, target, days, members });
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.error ?? "");
  }

  return (
    <form className="grid fade-in" style={{ gap: 14 }} onSubmit={submit}>
      <div className="chips">
        {IDEAS.map((i) => (
          <button
            type="button"
            key={i.title}
            className="chip"
            onClick={() => {
              setTitle(i.title);
              setMetric(i.metric);
              setTarget(i.target);
              setDays(i.days);
            }}
          >
            {i.title}
          </button>
        ))}
      </div>
      <input className="input" placeholder="Challenge name" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="row" style={{ flexWrap: "wrap" }}>
        <label className="field" style={{ flex: 1 }}>
          Count
          <select className="input" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            <option value="all">Any goal</option>
            <option value="academic">Academic goals</option>
            <option value="personal">Personal goals</option>
          </select>
        </label>
        <label className="field" style={{ width: 110 }}>
          Each person
          <input className="input" type="number" min={1} max={500} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </label>
      </div>
      <div className="grid" style={{ gap: 8 }}>
        <div className="eyebrow">How long</div>
        <div className="chips">
          {[3, 7, 14, 30].map((d) => (
            <button type="button" key={d} className={`chip ${days === d ? "on" : ""}`} onClick={() => setDays(d)}>
              {d} days
            </button>
          ))}
        </div>
      </div>
      <div className="grid" style={{ gap: 8 }}>
        <div className="eyebrow">Who's in</div>
        <div className="chips">
          {friends.map((f) => (
            <button
              type="button"
              key={f.id}
              className={`chip ${members.includes(f.id) ? "on" : ""}`}
              onClick={() => setMembers(members.includes(f.id) ? members.filter((m) => m !== f.id) : [...members, f.id])}
            >
              {f.name}
            </button>
          ))}
          {friends.length === 0 && <span className="muted" style={{ fontSize: 14 }}>Just you for now. Invite friends to make it a race.</span>}
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="row">
        <button className="btn" type="submit" disabled={busy || !title.trim()}>
          Start challenge
        </button>
        <button className="btn ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
