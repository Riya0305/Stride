"use client";

import { repeatLabel, type Goal } from "@/lib/store";
import { Icon } from "./Icon";

export function GoalItem({ goal, done, disabled, onToggle }: { goal: Goal; done: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <button
      className={`goal-item ${goal.category} ${done ? "done" : ""}`}
      onClick={onToggle}
      aria-pressed={done}
      disabled={disabled}
      title={disabled ? "You can check this off on the day" : undefined}
    >
      <span className="check">{done && <Icon name="check" size={16} stroke={3} />}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <div className="title">{goal.title}</div>
        <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
          {repeatLabel(goal)}
        </div>
      </span>
      <span className={`tag ${goal.category}`}>{goal.category}</span>
    </button>
  );
}
