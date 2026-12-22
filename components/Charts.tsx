"use client";

import { useState } from "react";
import type { DayStat } from "@/lib/stats";

export function Ring({ value, size = 132, stroke = 12, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: "stroke-dashoffset .6s cubic-bezier(.2,1,.4,1)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
        <div>
          <div className="display" style={{ fontSize: size * 0.24, fontWeight: 700, lineHeight: 1 }}>
            {Math.round(v * 100)}%
          </div>
          {label && <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>{label}</div>}
        </div>
      </div>
    </div>
  );
}

/** Completed vs. due per day. */
export function WeekBars({ data }: { data: DayStat[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.due));
  const H = 150;
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${data.length}, 1fr)`, gap: 10, alignItems: "end", height: H }}>
        {data.map((d, i) => {
          const dueH = (d.due / max) * H;
          const doneH = (d.done / max) * H;
          const today = i === data.length - 1;
          return (
            <div
              key={d.key}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ position: "relative", height: "100%", display: "flex", alignItems: "end" }}
            >
              {hover === i && (
                <div
                  style={{
                    position: "absolute",
                    bottom: Math.max(dueH, 8) + 8,
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "var(--ink)",
                    color: "var(--bg)",
                    fontSize: 12,
                    fontWeight: 600,
                    padding: "4px 8px",
                    borderRadius: 8,
                    whiteSpace: "nowrap",
                    zIndex: 2,
                  }}
                >
                  {d.done}/{d.due} done
                </div>
              )}
              <div
                style={{
                  width: "100%",
                  height: Math.max(dueH, 6),
                  borderRadius: 10,
                  background: "var(--surface-2)",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: doneH,
                    borderRadius: 10,
                    background: today ? "var(--accent)" : "var(--brand)",
                    transition: "height .5s cubic-bezier(.2,1,.4,1)",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${data.length}, 1fr)`, gap: 10, marginTop: 10 }}>
        {data.map((d, i) => (
          <div key={d.key} className="muted" style={{ fontSize: 12, textAlign: "center", fontWeight: i === data.length - 1 ? 700 : 500 }}>
            {i === data.length - 1 ? "Today" : d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Donut({ academic, personal }: { academic: number; personal: number }) {
  const total = academic + personal;
  const size = 120;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const a = total ? academic / total : 0;
  return (
    <div className="row" style={{ gap: 22 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flex: "none" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        {total > 0 && (
          <>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--personal)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="var(--academic)"
              strokeWidth={stroke}
              strokeDasharray={`${c * a} ${c}`}
            />
          </>
        )}
      </svg>
      <div className="grid" style={{ gap: 12 }}>
        <Legend color="var(--academic)" label="Academic" value={academic} pct={total ? Math.round(a * 100) : 0} />
        <Legend color="var(--personal)" label="Personal" value={personal} pct={total ? 100 - Math.round(a * 100) : 0} />
      </div>
    </div>
  );
}

function Legend({ color, label, value, pct }: { color: string; label: string; value: number; pct: number }) {
  return (
    <div>
      <div className="row" style={{ gap: 8, fontSize: 13 }}>
        <span className="dot" style={{ background: color }} />
        <span className="muted">{label}</span>
      </div>
      <div className="display" style={{ fontSize: 22, fontWeight: 700 }}>
        {value} <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>· {pct}%</span>
      </div>
    </div>
  );
}

/** Twelve weeks of days, shaded by how much got done. */
export function Heatmap({ data }: { data: DayStat[] }) {
  const weeks: DayStat[][] = [];
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7));
  return (
    <div style={{ display: "flex", gap: 4, overflowX: "auto" }}>
      {weeks.map((w, wi) => (
        <div key={wi} style={{ display: "grid", gap: 4 }}>
          {w.map((d) => {
            const ratio = d.due ? d.done / d.due : 0;
            return (
              <div
                key={d.key}
                title={`${d.key}: ${d.done}/${d.due}`}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 5,
                  background: ratio ? `color-mix(in srgb, var(--accent) ${20 + ratio * 80}%, var(--surface-2))` : "var(--surface-2)",
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
