"use client";

import { useState } from "react";
import { GoalSheet } from "@/components/GoalSheet";
import { Icon } from "@/components/Icon";
import { repeatLabel, useStore, type Category, type Goal } from "@/lib/store";

export default function Goals() {
  const { goals, done, deleteGoal } = useStore();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [adding, setAdding] = useState(false);

  const countFor = (id: string) => Object.values(done).filter((ids) => ids.includes(id)).length;

  return (
    <div className="grid" style={{ gap: 26 }}>
      <header className="spread fade-in" style={{ flexWrap: "wrap" }}>
        <div>
          <div className="eyebrow">Your goals</div>
          <h1 className="hero-title" style={{ marginTop: 8 }}>
            {goals.length} goal{goals.length === 1 ? "" : "s"} in motion
          </h1>
        </div>
        <button className="btn" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> New goal
        </button>
      </header>

      {(["academic", "personal"] as Category[]).map((cat) => {
        const list = goals.filter((g) => g.category === cat);
        return (
          <section key={cat} className="card fade-in">
            <div className="row" style={{ marginBottom: 14 }}>
              <span className="dot" style={{ background: `var(--${cat})`, width: 12, height: 12 }} />
              <h2 style={{ fontSize: 22, textTransform: "capitalize" }}>{cat}</h2>
              <span className="muted">{list.length}</span>
            </div>
            {list.length === 0 ? (
              <div className="empty">No {cat} goals yet.</div>
            ) : (
              <div className="grid" style={{ gap: 8 }}>
                {list.map((g) => (
                  <div key={g.id} className="goal-item" style={{ cursor: "default" }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <div className="title">{g.title}</div>
                      <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                        {repeatLabel(g)} · done {countFor(g.id)}×
                      </div>
                    </span>
                    <button className="btn ghost small" onClick={() => setEditing(g)} aria-label="Edit">
                      <Icon name="edit" size={16} />
                    </button>
                    <button
                      className="btn ghost small"
                      aria-label="Delete"
                      onClick={() => confirm(`Delete "${g.title}"?`) && deleteGoal(g.id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {(adding || editing) && (
        <GoalSheet
          goal={editing ?? undefined}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
