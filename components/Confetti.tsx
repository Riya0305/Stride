"use client";

import { useEffect, useState } from "react";

const COLORS = ["var(--accent)", "var(--academic)", "var(--personal)", "var(--brand)"];

/** Bursts confetti each time `fire` goes up. */
export function Confetti({ fire }: { fire: number }) {
  const [pieces, setPieces] = useState<{ x: number; y: number; r: number; c: string; d: number }[]>([]);

  useEffect(() => {
    if (!fire) return;
    setPieces(
      Array.from({ length: 36 }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 80 + Math.random() * 160;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 60,
          r: Math.random() * 720 - 360,
          c: COLORS[Math.floor(Math.random() * COLORS.length)],
          d: 0.7 + Math.random() * 0.5,
        };
      }),
    );
    const t = setTimeout(() => setPieces([]), 1400);
    return () => clearTimeout(t);
  }, [fire]);

  if (!pieces.length) return null;
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={`${fire}-${i}`}
          style={
            {
              background: p.c,
              animationDuration: `${p.d}s`,
              "--x": `${p.x}px`,
              "--y": `${p.y}px`,
              "--r": `${p.r}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
