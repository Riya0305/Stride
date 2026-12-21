"use client";

import { useState } from "react";
import { dayKey, DAY_LETTER, fromKey } from "@/lib/dates";
import { isDue, nextDue, useStore, type Category, type Goal, type Repeat } from "@/lib/store";
import { Icon } from "./Icon";

const REPEATS: { id: Repeat; label: string }[] = [
  { id: "once", label: "Just once" },
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays" },
  { id: "custom", label: "Pick days" },
];

export function GoalSheet({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { addGoal, updateGoal } = useStore();
  const [category, setCategory] = useState<Category | null>(goal?.category ?? null);
  const [title, setTitle] = useState(goal?.title ?? "");
  const [repeat, setRepeat] = useState<Repeat>(goal?.repeat ?? "once");
  const [days, setDays] = useState<number[]>(goal?.days ?? [new Date().getDay()]);
  const [date, setDate] = useState(goal?.startDate ?? dayKey());

  const valid = category && title.trim() && (repeat !== "custom" || days.length > 0);
  const today = dayKey();
  const draft: Goal = { id: "", createdAt: "", title, category: category ?? "personal", repeat, days, startDate: date };
  const first = isDue(draft, today) ? today : nextDue(draft, today);
  const when = !first
    ? repeat === "custom" && days.length === 0
      ? "Pick at least one day."
      : "This date has already passed."
    : first === today
      ? "Shows up on today's list."
      : `First shows up ${fromKey(first).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}.`;

  function save() {
    if (!valid || !category) return;
    const data = { title: title.trim(), category, repeat, days, startDate: date };
    if (goal) updateGoal({ ...goal, ...data });
    else addGoal(data);
    onClose();
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={goal ? "Edit goal" : "New goal"}>
        <div className="spread" style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 28 }}>{goal ? "Edit goal" : "New goal"}</h2>
          <button className="btn ghost small" onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>

        <form
          className="grid"
          style={{ gap: 22 }}
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="grid" style={{ gap: 10 }}>
            <div className="eyebrow">Is this personal or academic?</div>
            <div className="cat-pick">
              {(["academic", "personal"] as Category[]).map((c) => (
                <button
                  type="button"
                  key={c}
                  className={`cat-card ${c} ${category === c ? "on" : ""}`}
                  onClick={() => setCategory(c)}
                >
                  <span className="icon">
                    <Icon name={c === "academic" ? "book" : "heart"} />
                  </span>
                  <b style={{ textTransform: "capitalize", fontSize: 17 }}>{c}</b>
                  <span className="muted" style={{ fontSize: 13 }}>
                    {c === "academic" ? "Classes, study, career prep" : "Health, habits, life"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {category && (
            <div className="grid fade-in" style={{ gap: 22 }}>
              <label className="field">
                What's the goal?
                <input
                  autoFocus
                  className="input"
                  placeholder={category === "academic" ? "Review lecture notes for 30 min" : "Go for a run"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <div className="grid" style={{ gap: 10 }}>
                <div className="eyebrow">Repeat</div>
                <div className="chips">
                  {REPEATS.map((r) => (
                    <button type="button" key={r.id} className={`chip ${repeat === r.id ? "on" : ""}`} onClick={() => setRepeat(r.id)}>
                      {r.label}
                    </button>
                  ))}
                </div>
                {repeat === "custom" && (
                  <div className="days">
                    {DAY_LETTER.map((d, i) => (
                      <button
                        type="button"
                        key={i}
                        className={`${days.includes(i) ? "on" : ""} ${i === new Date().getDay() ? "today" : ""}`}
                        title={i === new Date().getDay() ? "Today" : undefined}
                        onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label className="field">
                {repeat === "once" ? "On" : "Starting"}
                <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 220 }} />
              </label>
            </div>
          )}

          {category && (
            <div className="when">
              <Icon name="bell" size={15} /> {when}
            </div>
          )}
          <button className="btn" type="submit" disabled={!valid}>
            {goal ? "Save changes" : "Add goal"}
          </button>
        </form>
      </div>
    </div>
  );
}
