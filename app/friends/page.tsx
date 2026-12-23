"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Avatar, Leaderboard, useRows } from "@/components/Leaderboard";
import { BuddyCard, ChallengeCard, ChallengeForm } from "@/components/Social";
import { Ticket } from "@/components/Ticket";
import { inviteUrl } from "@/lib/invite";
import { useStore } from "@/lib/store";
import { getInviteCode, useSocial } from "@/lib/useSocial";

export default function Friends() {
  const { profile } = useStore();
  const social = useSocial();
  const friends = social.data?.friends ?? [];
  const rows = useRows(social.data?.friends);
  const [code, setCode] = useState("");
  const [toast, setToast] = useState("");
  const [making, setMaking] = useState(false);

  useEffect(() => {
    getInviteCode().then((r) => r.ok && setCode(String(r.code)));
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  async function send() {
    if (!code) return;
    const link = inviteUrl(window.location.origin, code);
    const text = `${profile?.name} sent you a ticket to Stride 🎟️ come track goals with me:`;
    try {
      if (navigator.share) await navigator.share({ title: "You're invited to Stride", text, url: link });
      else {
        await navigator.clipboard.writeText(`${text} ${link}`);
        setToast("Invite link copied");
      }
    } catch {
      /* share sheet closed */
    }
  }

  const podium = rows.slice(0, 3);

  return (
    <div className="grid" style={{ gap: 22 }}>
      <header className="fade-in">
        <div className="eyebrow">Friends</div>
        <h1 className="hero-title" style={{ marginTop: 8 }}>
          Race the people who push you.
        </h1>
      </header>
      {social.error && <div className="error">{social.error}</div>}

      <section className="dash friends">
        <div className="grid" style={{ gap: 16, alignContent: "start" }}>
          <div className="card fade-in">
            <div className="spread" style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: 22 }}>This week</h2>
              <span className="muted" style={{ fontSize: 13 }}>
                10 pts per goal
              </span>
            </div>
            {podium.length >= 2 && (
              <div className="podium" style={{ marginBottom: 20 }}>
                {[podium[1], podium[0], podium[2]].map((r, i) =>
                  r ? (
                    <div key={r.id} className="grid" style={{ gap: 8, justifyItems: "center" }}>
                      <Avatar name={r.name} size={i === 1 ? 58 : 46} />
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{r.me ? "You" : r.name}</div>
                      <div
                        className="step"
                        style={{ width: "100%", height: [70, 100, 52][i], background: i === 1 ? "var(--brand)" : undefined, color: i === 1 ? "var(--brand-ink)" : undefined }}
                      >
                        {[2, 1, 3][i]}
                        <div style={{ fontSize: 12, fontWeight: 500, opacity: 0.7 }}>{r.points} pts</div>
                      </div>
                    </div>
                  ) : (
                    <div key={i} />
                  ),
                )}
              </div>
            )}
            <Leaderboard friends={social.data?.friends} onReact={social.react} />
            {social.data && friends.length === 0 && (
              <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>
                It's just you so far. Send a ticket to get some competition →
              </p>
            )}
          </div>

          <div className="card fade-in">
            <div className="spread" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 22 }}>Challenges</h2>
              {!making && (
                <button className="btn small" onClick={() => setMaking(true)}>
                  <Icon name="plus" size={16} /> New
                </button>
              )}
            </div>
            {making ? (
              <ChallengeForm friends={friends} onCreate={social.createChallenge} onDone={() => setMaking(false)} />
            ) : (social.data?.challenges.length ?? 0) === 0 ? (
              <div className="empty">Start a race: who finishes the most goals this week?</div>
            ) : (
              <div className="grid" style={{ gap: 12 }}>
                {social.data!.challenges.map((c) => (
                  <ChallengeCard key={c.id} c={c} onLeave={() => confirm(`Leave "${c.title}"?`) && social.leaveChallenge(c.id)} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid" style={{ gap: 16, alignContent: "start" }}>
          <div className="card fade-in">
            <BuddyCard friends={friends} onPick={social.setBuddy} onNudge={(id) => social.react(id, "nudge")} />
          </div>

          <div className="card fade-in grid" style={{ gap: 18 }}>
            <div>
              <h2 style={{ fontSize: 22 }}>Send a ticket</h2>
              <p className="muted" style={{ margin: "6px 0 0", fontSize: 14 }}>
                Your friend opens it, signs up with their email, and you're on each other's board.
              </p>
            </div>
            {profile && <Ticket from={profile.name} major={profile.major} />}
            <button className="btn accent" onClick={send} disabled={!code}>
              <Icon name="ticket" size={18} /> Send ticket
            </button>
          </div>

          {friends.length > 0 && (
            <div className="card fade-in">
              <h3 style={{ marginBottom: 10 }}>Your crew</h3>
              {friends.map((f) => (
                <div key={f.id} className="spread" style={{ padding: "8px 0" }}>
                  <div className="row">
                    <Avatar name={f.name} size={34} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {f.major}
                      </div>
                    </div>
                  </div>
                  <button className="btn ghost small" onClick={() => confirm(`Remove ${f.name} from your crew?`) && social.unfriend(f.id)} aria-label={`Remove ${f.name}`}>
                    <Icon name="x" size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
