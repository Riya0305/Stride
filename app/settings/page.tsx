"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { NotifyFields } from "@/components/NotifyFields";
import { ThemePicker } from "@/components/ThemePicker";
import { useAuth } from "@/lib/auth";
import { dayKey } from "@/lib/dates";
import { isDue, useStore, type Profile } from "@/lib/store";

export default function Settings() {
  const { profile, saveProfile, reset, goals, done } = useStore();
  const { email: account, signOut } = useAuth();
  const [p, setP] = useState<Profile>(profile!);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const dirty = JSON.stringify(p) !== JSON.stringify(profile);

  async function deleteAccount() {
    if (!confirm("Delete your Stride account? Your goals, streaks, friends and challenges will be gone for good.")) return;
    const res = await fetch("/api/account", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      alert("Couldn't delete your account. Check your connection and try again.");
      return;
    }
    if (account) localStorage.removeItem(`stride:v1:${account}`);
    location.href = "/";
  }

  async function testReminder() {
    setSending(true);
    setStatus(null);
    const today = dayKey();
    const left = goals.filter((g) => isDue(g, today) && !(done[today] ?? []).includes(g.id));
    const message = left.length
      ? `Hey ${p.name}, ${left.length} goal${left.length === 1 ? "" : "s"} left today: ${left.map((g) => g.title).join(", ")}.`
      : `Hey ${p.name}, you're all caught up today. Keep the streak going!`;
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: p.channel, to: p.channel === "email" ? p.email : p.phone, message }),
      });
      const data = await res.json();
      setStatus(res.ok ? { ok: true, text: "Sent. Check your " + (p.channel === "email" ? "inbox" : "phone") + "." } : { ok: false, text: data.error });
    } catch {
      setStatus({ ok: false, text: "Couldn't reach the server." });
    }
    setSending(false);
  }

  return (
    <div className="grid" style={{ gap: 22, maxWidth: 760 }}>
      <header className="fade-in">
        <div className="eyebrow">Settings</div>
        <h1 className="hero-title" style={{ marginTop: 8 }}>
          Make it yours.
        </h1>
      </header>

      <section className="card fade-in grid" style={{ gap: 16 }}>
        <h2 style={{ fontSize: 22 }}>Profile</h2>
        <label className="field">
          Name
          <input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="field">
          Major
          <input className="input" value={p.major} onChange={(e) => setP({ ...p, major: e.target.value })} />
        </label>
        <label className="field">
          Career goals
          <textarea className="input" rows={2} style={{ resize: "vertical" }} value={p.career} onChange={(e) => setP({ ...p, career: e.target.value })} />
        </label>
      </section>

      <section className="card fade-in grid" style={{ gap: 16 }}>
        <h2 style={{ fontSize: 22 }}>Reminders</h2>
        <NotifyFields value={p} onChange={setP} />
        {p.channel !== "none" && (
          <div className="row" style={{ flexWrap: "wrap" }}>
            <button className="btn ghost small" onClick={testReminder} disabled={sending}>
              <Icon name="bell" size={16} /> {sending ? "Sending…" : "Send a test reminder"}
            </button>
            {status && (
              <span style={{ fontSize: 14, color: status.ok ? "var(--accent)" : "#d9534f" }}>{status.text}</span>
            )}
          </div>
        )}
      </section>

      {dirty && (
        <div className="row fade-in">
          <button className="btn" onClick={() => saveProfile(p)}>
            Save changes
          </button>
          <button className="btn ghost" onClick={() => setP(profile!)}>
            Discard
          </button>
        </div>
      )}

      <section className="card fade-in grid" style={{ gap: 16 }}>
        <h2 style={{ fontSize: 22 }}>Theme</h2>
        <ThemePicker />
      </section>

      <section className="card fade-in spread" style={{ flexWrap: "wrap" }}>
        <div>
          <h3>Account</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
            Signed in as {account ?? "—"}
          </p>
        </div>
        <button className="btn ghost small" onClick={signOut}>
          Sign out
        </button>
      </section>

      <section className="card fade-in spread" style={{ flexWrap: "wrap" }}>
        <div>
          <h3>Start over</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
            Erases your profile, goals and history from this device.
          </p>
        </div>
        <button className="btn danger small" onClick={() => confirm("Erase everything? This can't be undone.") && reset()}>
          Erase data
        </button>
      </section>

      <section className="card fade-in spread" style={{ flexWrap: "wrap" }}>
        <div>
          <h3>Delete account</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
            Removes your account, goals, friends and challenges from Stride for good.
          </p>
        </div>
        <button className="btn danger small" onClick={deleteAccount}>
          Delete account
        </button>
      </section>
    </div>
  );
}
