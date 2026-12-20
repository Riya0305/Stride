"use client";

import type { Channel, Profile } from "@/lib/store";
import { Icon } from "./Icon";

const OPTIONS: { id: Channel; label: string; icon: string }[] = [
  { id: "email", label: "Email", icon: "mail" },
  { id: "sms", label: "Text", icon: "phone" },
  { id: "none", label: "No reminders", icon: "bell" },
];

export function NotifyFields({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="chips">
        {OPTIONS.map((o) => (
          <button
            type="button"
            key={o.id}
            className={`chip ${value.channel === o.id ? "on" : ""}`}
            onClick={() => onChange({ ...value, channel: o.id })}
            style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <Icon name={o.icon} size={16} /> {o.label}
          </button>
        ))}
      </div>
      {value.channel === "email" && (
        <label className="field">
          Email address
          <input
            className="input"
            type="email"
            placeholder="you@school.edu"
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
          />
        </label>
      )}
      {value.channel === "sms" && (
        <label className="field">
          Phone number
          <input
            className="input"
            type="tel"
            placeholder="+1 555 123 4567"
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
          />
        </label>
      )}
      {value.channel !== "none" && (
        <label className="field">
          Daily reminder at
          <input
            className="input"
            type="time"
            value={value.remindAt}
            onChange={(e) => onChange({ ...value, remindAt: e.target.value })}
            style={{ maxWidth: 180 }}
          />
        </label>
      )}
    </div>
  );
}
