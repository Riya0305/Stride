"use client";

import { THEMES, useStore } from "@/lib/store";

export function ThemePicker() {
  const { theme, setTheme } = useStore();
  return (
    <div className="theme-grid">
      {THEMES.map((t) => (
        <button type="button" key={t.id} className={`theme-card ${theme === t.id ? "on" : ""}`} onClick={() => setTheme(t.id)}>
          <div className="theme-preview" style={{ background: t.swatch[0], border: "1px solid rgba(0,0,0,.06)" }}>
            <div style={{ position: "absolute", left: 10, top: 10, right: 40, height: 14, borderRadius: 6, background: t.swatch[1] }} />
            <div style={{ position: "absolute", left: 10, top: 30, width: 50, height: 8, borderRadius: 4, background: t.swatch[1], opacity: 0.25 }} />
            <div style={{ position: "absolute", right: 10, bottom: 10, width: 24, height: 24, borderRadius: 8, background: t.swatch[2] }} />
          </div>
          <span className="spread">
            {t.name}
            {t.ambient && <span className="tag academic" style={{ fontSize: 10, padding: "2px 7px" }}>animated</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
