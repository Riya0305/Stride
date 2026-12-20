"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { readPendingInvite } from "@/lib/invite";
import { Icon } from "./Icon";

export function SignIn() {
  const { signedIn } = useAuth();
  const [step, setStep] = useState<"email" | "code">("email");
  const [raw, setRaw] = useState("");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [inviter, setInviter] = useState<string | null>(null);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => setInviter(readPendingInvite()?.from ?? null), []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: raw }),
    }).catch(() => null);
    const data = res ? await res.json() : { error: "Couldn't reach the server." };
    setBusy(false);
    if (!res?.ok) return setError(data.error);
    setEmail(data.email);
    setDevCode(data.devCode ?? null);
    setDigits(["", "", "", "", "", ""]);
    setStep("code");
    setWait(30);
    setTimeout(() => boxes.current[0]?.focus(), 50);
  }

  async function verify(code: string) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, code }),
    }).catch(() => null);
    const data = res ? await res.json() : { error: "Couldn't reach the server." };
    setBusy(false);
    if (!res?.ok) {
      setError(data.error);
      setDigits(["", "", "", "", "", ""]);
      boxes.current[0]?.focus();
      return;
    }
    signedIn(data.email);
  }

  function setDigit(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      // pasted the whole code
      const all = clean.slice(0, 6).split("");
      const next = [...all, ...Array(6 - all.length).fill("")];
      setDigits(next);
      if (all.length === 6) verify(all.join(""));
      else boxes.current[all.length]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) boxes.current[i + 1]?.focus();
    if (next.every(Boolean)) verify(next.join(""));
  }

  return (
    <div className="onboard">
      <div className="onboard-art">
        <div className="orb" style={{ width: 380, height: 380, right: -120, top: -100, background: "var(--accent)", opacity: 0.35 }} />
        <div className="orb" style={{ width: 220, height: 220, left: -60, bottom: -60, background: "var(--personal)", opacity: 0.3 }} />
        <div className="logo" style={{ padding: 0, position: "relative" }}>
          <span className="logo-mark" style={{ background: "var(--brand-ink)", color: "var(--brand)" }}>
            <Icon name="arrow" size={18} stroke={2.6} />
          </span>
          Stride
        </div>
        <div className="big" style={{ position: "relative" }}>
          Show up.
          <br />
          <span style={{ color: "var(--accent)" }}>Check it</span>
          <br />
          off.
        </div>
        <div style={{ position: "relative", opacity: 0.7, maxWidth: 320 }}>
          {inviter ? `${inviter} sent you a ticket. Sign in to join their leaderboard.` : "School goals, life goals, one streak."}
        </div>
      </div>

      <div className="onboard-form fade-in" key={step}>
        {step === "email" ? (
          <form onSubmit={sendCode} className="grid" style={{ gap: 26 }}>
            <div className="grid" style={{ gap: 10 }}>
              <div className="eyebrow">Welcome</div>
              <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)" }}>What's your email?</h1>
              <p className="muted" style={{ margin: 0 }}>
                We'll send you a 6-digit code. No passwords to remember.
              </p>
            </div>
            <div className="phone-field">
              <Icon name="mail" />
              <input
                autoFocus
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="you@school.edu"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
              />
            </div>
            {error && <div className="error">{error}</div>}
            <button className="btn" type="submit" disabled={busy || !/\S+@\S+\.\S+/.test(raw)} style={{ justifySelf: "start" }}>
              {busy ? "Sending…" : "Email me a code"} <Icon name="arrow" size={18} />
            </button>
          </form>
        ) : (
          <div className="grid" style={{ gap: 26 }}>
            <div className="grid" style={{ gap: 10 }}>
              <div className="eyebrow">Check your inbox</div>
              <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)" }}>Enter the code</h1>
              <p className="muted" style={{ margin: 0 }}>
                Sent to {email}. Check spam if it's not there.{" "}
                <button className="link" onClick={() => setStep("email")}>
                  Change
                </button>
              </p>
            </div>
            {devCode && (
              <div className="dev-note">
                Test mode (email isn't connected yet): your code is <b>{devCode}</b>
              </div>
            )}
            <div className="otp">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    boxes.current[i] = el;
                  }}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={i === 0 ? 6 : 1}
                  value={d}
                  disabled={busy}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !d && i > 0) boxes.current[i - 1]?.focus();
                  }}
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>
            {error && <div className="error">{error}</div>}
            <button className="btn ghost small" style={{ justifySelf: "start" }} disabled={wait > 0 || busy} onClick={() => sendCode()}>
              {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
