"use client";

import { useMemo } from "react";
import { THEMES, type ThemeId } from "@/lib/store";

/** The moving background for themes that have one: petals, snow or aurora light. */
export function Ambient({ theme }: { theme: ThemeId }) {
  const kind = THEMES.find((t) => t.id === theme)?.ambient;
  const bits = useMemo(
    () =>
      Array.from({ length: 22 }, () => ({
        left: Math.random() * 100,
        dur: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
        sway: 2.5 + Math.random() * 3,
        size: 0.6 + Math.random() * 0.8,
      })),
    [],
  );

  if (!kind) return null;

  if (kind === "aurora") {
    return (
      <div className="ambient" aria-hidden>
        <div className="glow" style={{ width: "55vw", height: "55vw", left: "-10vw", top: "-20vw", background: "#2ee6b0" }} />
        <div className="glow" style={{ width: "45vw", height: "45vw", right: "-10vw", top: "10vh", background: "#7a5cff", animationDelay: "-6s" }} />
        <div className="glow" style={{ width: "40vw", height: "40vw", left: "30vw", bottom: "-20vw", background: "#ff6fcf", animationDelay: "-12s", opacity: 0.3 }} />
      </div>
    );
  }

  return (
    <div className="ambient" aria-hidden>
      {bits.map((b, i) => (
        <span key={i} className="fall" style={{ left: `${b.left}%`, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}>
          {kind === "petals" ? (
            <span className="petal" style={{ animationDuration: `${b.sway}s`, transform: `scale(${b.size})`, width: 14 * b.size, height: 11 * b.size }} />
          ) : (
            <span className="flake" style={{ animationDuration: `${b.sway}s`, width: 4 + b.size * 5, height: 4 + b.size * 5, opacity: 0.5 + b.size * 0.3 }} />
          )}
        </span>
      ))}
    </div>
  );
}
