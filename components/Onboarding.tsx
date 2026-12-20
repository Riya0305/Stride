"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { dayKey } from "@/lib/dates";
import { readPendingInvite } from "@/lib/invite";
import { clearStarterPlan, readStarterPlan } from "@/lib/plans";
import { useStore, type Category, type Channel, type Profile } from "@/lib/store";
import { Icon } from "./Icon";
import { NotifyFields } from "./NotifyFields";
import { ThemePicker } from "./ThemePicker";

const MAJORS = ["Computer Science", "Biology", "Business", "Psychology", "Engineering", "Nursing", "Economics", "Design"];
const CAREERS = ["Software Engineer", "AI Engineer", "Doctor", "Product Manager", "Researcher", "Founder", "Data Scientist", "Designer"];

const BY_MAJOR: Record<string, string[]> = {
  "Computer Science": ["LeetCode 2 problems", "Work on a side project"],
  Biology: ["Review flashcards", "Read one research paper"],
  Business: ["Read business news", "Network with one person"],
  Psychology: ["Read a chapter", "Review lecture notes"],
  Engineering: ["Do practice problems", "Work on lab report"],
  Nursing: ["Review flashcards", "Practice clinical skills"],
  Economics: ["Read the news", "Do problem set"],
  Design: ["Sketch for 20 min", "Add to portfolio"],
};

function suggestions(major: string, career: string): { title: string; category: Category }[] {
  const academic = [
    ...(BY_MAJOR[major] ?? []),
    "Study for 1 hour",
    "Go to every class",
    career ? `1 step toward ${career}` : "Apply to 1 internship",
  ];
  const personal = ["Drink 8 glasses of water", "Move for 30 min", "Read 10 pages", "Sleep by midnight", "No phone first hour"];
  return [...academic.map((title) => ({ title, category: "academic" as const })), ...personal.map((title) => ({ title, category: "personal" as const }))];
}

export function Onboarding() {
  const { saveProfile, addGoal } = useStore();
  const { email: signInEmail } = useAuth();
  const [step, setStep] = useState(0);
  const [inviter, setInviter] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ title: string; category: Category }[]>([]);
  const [custom, setCustom] = useState("");
  const [customCat, setCustomCat] = useState<Category>("academic");
  const [p, setP] = useState<Profile>({
    name: "",
    major: "",
    career: "",
    channel: "email" as Channel,
    email: signInEmail ?? "",
    phone: "",
    remindAt: "08:00",
  });

  useEffect(() => {
    setInviter(readPendingInvite()?.from ?? null);
    // carry over the plan they built on the landing page
    const plan = readStarterPlan();
    if (plan) {
      setP((x) => ({ ...x, major: plan.major, career: plan.career }));
      setPicked(plan.goals);
    }
  }, []);

  const isPicked = (t: string) => picked.some((x) => x.title === t);
  const togglePick = (g: { title: string; category: Category }) =>
    setPicked(isPicked(g.title) ? picked.filter((x) => x.title !== g.title) : [...picked, g]);

  const steps = [
    {
      eyebrow: "Let's start",
      title: "What should we call you?",
      valid: p.name.trim().length > 0,
      body: <input autoFocus className="input big" placeholder="Your name" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />,
    },
    {
      eyebrow: "Academics",
      title: "What's your major?",
      valid: p.major.trim().length > 0,
      body: (
        <div className="grid">
          <input autoFocus className="input big" placeholder="e.g. Computer Science" value={p.major} onChange={(e) => setP({ ...p, major: e.target.value })} />
          <div className="chips">
            {MAJORS.map((m) => (
              <button type="button" key={m} className={`chip ${p.major === m ? "on" : ""}`} onClick={() => setP({ ...p, major: m })}>
                {m}
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      eyebrow: "The big picture",
      title: "Where are you headed?",
      valid: p.career.trim().length > 0,
      body: (
        <div className="grid">
          <input autoFocus className="input big" placeholder="Dream role" value={p.career} onChange={(e) => setP({ ...p, career: e.target.value })} />
          <div className="chips">
            {CAREERS.map((c) => (
              <button type="button" key={c} className={`chip ${p.career === c ? "on" : ""}`} onClick={() => setP({ ...p, career: c })}>
                {c}
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      eyebrow: "Your first goals",
      title: "Pick a few to start.",
      valid: true,
      body: (
        <div className="grid" style={{ gap: 16 }}>
          {(["academic", "personal"] as Category[]).map((cat) => (
            <div key={cat} className="grid" style={{ gap: 8 }}>
              <div className="row" style={{ gap: 8, fontSize: 13, fontWeight: 600, textTransform: "capitalize" }}>
                <span className="dot" style={{ background: `var(--${cat})` }} /> {cat}
              </div>
              <div className="chips">
                {[...suggestions(p.major, p.career), ...picked.filter((x) => !suggestions(p.major, p.career).some((s) => s.title === x.title))]
                  .filter((g) => g.category === cat)
                  .map((g) => (
                    <button type="button" key={g.title} className={`chip pick ${cat} ${isPicked(g.title) ? "on" : ""}`} onClick={() => togglePick(g)}>
                      {isPicked(g.title) && <Icon name="check" size={14} stroke={3} />} {g.title}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          <div className="row" style={{ gap: 8 }}>
            <input
              className="input"
              placeholder="Or type your own"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && custom.trim()) {
                  e.preventDefault();
                  togglePick({ title: custom.trim(), category: customCat });
                  setCustom("");
                }
              }}
            />
            <button type="button" className="btn ghost small" onClick={() => setCustomCat(customCat === "academic" ? "personal" : "academic")}>
              <span className="dot" style={{ background: `var(--${customCat})` }} /> {customCat}
            </button>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            These repeat every day. You can change them later.
          </p>
        </div>
      ),
    },
    {
      eyebrow: "Reminders",
      title: "How should we nudge you?",
      valid:
        p.channel === "none" ||
        (p.channel === "email" && /\S+@\S+\.\S+/.test(p.email)) ||
        (p.channel === "sms" && p.phone.replace(/\D/g, "").length >= 10),
      body: <NotifyFields value={p} onChange={setP} />,
    },
    {
      eyebrow: "Make it yours",
      title: "Pick a vibe.",
      valid: true,
      body: <ThemePicker />,
    },
  ];

  const s = steps[step];
  const last = step === steps.length - 1;

  function next() {
    if (!s.valid) return;
    if (!last) return setStep(step + 1);
    for (const g of picked) addGoal({ title: g.title, category: g.category, repeat: "daily", days: [], startDate: dayKey() });
    saveProfile({ ...p, name: p.name.trim(), major: p.major.trim(), career: p.career.trim() });
    clearStarterPlan();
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

        <div className="preview-card">
          <div className="row" style={{ gap: 14 }}>
            <div className="preview-avatar">{(p.name.trim()[0] ?? "?").toUpperCase()}</div>
            <div style={{ minWidth: 0 }}>
              <div className="display clip" style={{ fontSize: 24, fontWeight: 700 }}>
                {p.name.trim() || "Your name"}
              </div>
              <div className="clip" style={{ opacity: 0.7, fontSize: 14 }}>
                {p.major.trim() || "Major"} {p.career.trim() ? `→ ${p.career.trim()}` : ""}
              </div>
            </div>
          </div>
          <div className="preview-goals">
            {picked.length === 0 ? (
              <div style={{ opacity: 0.55, fontSize: 14 }}>Your goals will show up here</div>
            ) : (
              picked.slice(0, 5).map((g) => (
                <div key={g.title} className="preview-goal">
                  <span className="dot" style={{ background: `var(--${g.category})` }} />
                  <span className="clip">{g.title}</span>
                </div>
              ))
            )}
            {picked.length > 5 && <div style={{ opacity: 0.6, fontSize: 13 }}>+{picked.length - 5} more</div>}
          </div>
        </div>

        <div style={{ position: "relative", opacity: 0.7, maxWidth: 320 }}>
          {inviter ? `${inviter} invited you. Finish setting up to join their leaderboard.` : "Small steps. Big moves."}
        </div>
      </div>

      <div className="onboard-form fade-in" key={step}>
        <div className="progress">
          {steps.map((_, i) => (
            <span key={i} className={i <= step ? "on" : ""} />
          ))}
        </div>
        <div className="grid" style={{ gap: 10 }}>
          <div className="eyebrow">
            {s.eyebrow} · {step + 1}/{steps.length}
          </div>
          <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)" }}>{s.title}</h1>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          className="grid"
          style={{ gap: 28 }}
        >
          {s.body}
          <div className="row">
            {step > 0 && (
              <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button type="submit" className="btn" disabled={!s.valid}>
              {last ? "Let's go" : step === 3 && picked.length === 0 ? "Skip for now" : "Continue"} <Icon name="arrow" size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
