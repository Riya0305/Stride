"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Donut, Heatmap, Ring, WeekBars } from "@/components/Charts";
import { Confetti } from "@/components/Confetti";
import { GoalItem } from "@/components/GoalItem";
import { GoalSheet } from "@/components/GoalSheet";
import { Icon } from "@/components/Icon";
import { Inbox, RecentCheers } from "@/components/Inbox";
import { Leaderboard } from "@/components/Leaderboard";
import { BuddyCard, ChallengeCard } from "@/components/Social";
import { useSocial } from "@/lib/useSocial";
import { addDays, DAY_LETTER, dayKey, fromKey, greeting } from "@/lib/dates";
import { bestStreak, categorySplit, dayStat, lastDays, streak, totalDone } from "@/lib/stats";
import { isDue, nextDue, useStore, type Category } from "@/lib/store";

const QUICK: { title: string; category: Category }[] = [
  { title: "Study for 1 hour", category: "academic" },
  { title: "Go to every class", category: "academic" },
  { title: "Drink 8 glasses of water", category: "personal" },
  { title: "Move for 30 min", category: "personal" },
  { title: "Read 10 pages", category: "personal" },
];

export default function Home() {
  const { profile, goals, done, toggle, addGoal } = useStore();
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<"all" | Category>("all");
  const today = dayKey();
  const [day, setDay] = useState(today);
  const [party, setParty] = useState(0);
  const social = useSocial();
  const friends = social.data?.friends ?? [];
  const today0 = dayKey();
  const liveChallenge = social.data?.challenges.find((c) => c.end >= today0);

  const isFuture = day > today;
  const dueThatDay = goals.filter((g) => isDue(g, day));
  const doneSet = new Set(done[day] ?? []);
  const shown = dueThatDay
    .filter((g) => filter === "all" || g.category === filter)
    .sort((a, b) => Number(doneSet.has(a.id)) - Number(doneSet.has(b.id)));
  const others = goals.filter((g) => !isDue(g, day) && (filter === "all" || g.category === filter));
  const completed = dueThatDay.filter((g) => doneSet.has(g.id)).length;
  const allDone = dueThatDay.length > 0 && completed === dueThatDay.length;

  // confetti the moment the last goal of the day gets checked
  const wasAllDone = useRef(allDone);
  useEffect(() => {
    if (allDone && !wasAllDone.current) setParty((p) => p + 1);
    wasAllDone.current = allDone;
  }, [allDone]);
  useEffect(() => {
    wasAllDone.current = allDone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const week = useMemo(() => lastDays(goals, done, 7), [goals, done]);
  const quarter = useMemo(() => lastDays(goals, done, 84), [goals, done]);
  const split = useMemo(() => categorySplit(goals, done), [goals, done]);
  const weekDue = week.reduce((n, d) => n + d.due, 0);
  const weekDone = week.reduce((n, d) => n + d.done, 0);
  const current = streak(goals, done);

  // this week, Sunday to Saturday
  const now = new Date();
  const strip = Array.from({ length: 7 }, (_, i) => dayKey(addDays(now, i - now.getDay())));

  const dayName = day === today ? "Today" : fromKey(day).toLocaleDateString(undefined, { weekday: "long" });
  const summary = isFuture
    ? dueThatDay.length
      ? `${dueThatDay.length} goal${dueThatDay.length === 1 ? "" : "s"} coming up`
      : "Nothing planned"
    : dueThatDay.length === 0
      ? "Nothing planned"
      : allDone
        ? "All done. Look at you go."
        : `${completed} of ${dueThatDay.length} done`;

  return (
    <div className="grid" style={{ gap: 22 }}>
      <header className="spread fade-in" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
        <div>
          <div className="eyebrow">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
          <h1 className="hero-title" style={{ marginTop: 8 }}>
            {greeting()}, {profile?.name}.
          </h1>
          <p className="muted" style={{ margin: "10px 0 0" }}>
            Every check gets you closer to <b style={{ color: "var(--ink)" }}>{profile?.career}</b>.
          </p>
        </div>
        <div className="row">
          <div className="streak-pill" title="Days in a row you finished everything">
            <Icon name="flame" size={18} /> {current} day{current === 1 ? "" : "s"}
          </div>
          <button className="btn" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> New goal
          </button>
        </div>
      </header>

      <section className="dash">
        <div className="card today-card fade-in">
          <div className="week-strip">
            {strip.map((k) => {
              const s = dayStat(goals, done, k);
              const pct = s.due ? s.done / s.due : 0;
              return (
                <button key={k} className={`day ${k === day ? "on" : ""} ${k === today ? "is-today" : ""}`} onClick={() => setDay(k)}>
                  <span className="dl">{DAY_LETTER[fromKey(k).getDay()]}</span>
                  <span className="dn">{fromKey(k).getDate()}</span>
                  <span className="dbar">
                    <span style={{ width: `${pct * 100}%` }} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="spread" style={{ margin: "22px 0 18px", flexWrap: "wrap" }}>
            <div className="row" style={{ gap: 18 }}>
              <Ring value={dueThatDay.length ? completed / dueThatDay.length : 0} size={84} stroke={9} />
              <div>
                <h2 style={{ fontSize: 24 }}>{dayName}</h2>
                <div className="muted" style={{ fontSize: 14 }}>
                  {summary}
                </div>
              </div>
            </div>
            <div className="seg">
              {(["all", "academic", "personal"] as const).map((f) => (
                <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)} style={{ textTransform: "capitalize" }}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid" style={{ gap: 8 }}>
            {shown.map((g) => (
              <GoalItem key={g.id} goal={g} done={doneSet.has(g.id)} disabled={isFuture} onToggle={() => toggle(g.id, day)} />
            ))}
          </div>

          {goals.length === 0 ? (
            <div className="empty-hero">
              <div className="empty-icon">
                <Icon name="target" size={30} />
              </div>
              <h3>Let's plan your first day</h3>
              <p className="muted" style={{ margin: 0 }}>
                Tap one to add it as a daily goal, or make your own.
              </p>
              <div className="chips" style={{ justifyContent: "center" }}>
                {QUICK.map((q) => (
                  <button
                    key={q.title}
                    className="chip quick"
                    onClick={() => addGoal({ title: q.title, category: q.category, repeat: "daily", days: [], startDate: today })}
                  >
                    <span className="dot" style={{ background: `var(--${q.category})` }} /> {q.title}
                  </button>
                ))}
              </div>
              <button className="btn small" onClick={() => setAdding(true)}>
                <Icon name="plus" size={16} /> Make my own
              </button>
            </div>
          ) : (
            shown.length === 0 && (
              <div className="empty">
                Nothing {filter === "all" ? "" : `${filter} `}on {day === today ? "today's" : `${dayName}'s`} list.{" "}
                <button className="link" onClick={() => setAdding(true)}>
                  Add one
                </button>
              </div>
            )
          )}

          {others.length > 0 && (
            <div style={{ marginTop: 22 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>
                Other goals
              </div>
              <div className="grid" style={{ gap: 6 }}>
                {others.map((g) => {
                  const next = nextDue(g, day);
                  return (
                    <div key={g.id} className="other-goal">
                      <span className="dot" style={{ background: `var(--${g.category})` }} />
                      <span style={{ flex: 1, minWidth: 0 }} className="clip">
                        {g.title}
                      </span>
                      <span className="muted" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
                        {next
                          ? `next ${next === dayKey(addDays(fromKey(today), 1)) ? "tomorrow" : fromKey(next).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`
                          : "done"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <Confetti fire={party} />
        </div>

        <div className="grid" style={{ gap: 16, alignContent: "start" }}>
          <section className="stats-2 fade-in">
            <Stat label="This week" value={weekDue ? Math.round((weekDone / weekDue) * 100) : 0} unit="%" brand />
            <Stat label="Completed" value={totalDone(done)} unit="all time" />
            <Stat label="Best streak" value={bestStreak(goals, done)} unit="days" />
            <Stat label="Goals" value={goals.length} unit="active" />
          </section>
          <div className="card fade-in">
            <div className="spread" style={{ marginBottom: 18 }}>
              <h3>Last 7 days</h3>
              <span className="muted" style={{ fontSize: 13 }}>
                {weekDone}/{weekDue} goals
              </span>
            </div>
            <WeekBars data={week} />
          </div>
        </div>
      </section>

      <section className="trio">
        <div className="card fade-in">
          {friends.length > 0 ? (
            <BuddyCard friends={friends} compact onNudge={(id) => social.react(id, "nudge")} />
          ) : (
            <div className="grid" style={{ gap: 12 }}>
              <div className="eyebrow">Accountability buddy</div>
              <h3>Goals stick when someone's watching.</h3>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                Invite a friend, pair up, and you'll each see the other's list every day.
              </p>
              <Link href="/friends" className="btn small" style={{ justifySelf: "start" }}>
                <Icon name="ticket" size={16} /> Send a ticket
              </Link>
            </div>
          )}
        </div>
        <div className="card fade-in">
          {liveChallenge ? (
            <>
              <div className="spread" style={{ marginBottom: 4 }}>
                <div className="eyebrow">Challenge</div>
                <Link href="/friends" className="muted" style={{ fontSize: 13, fontWeight: 600 }}>
                  All →
                </Link>
              </div>
              <ChallengeCard c={liveChallenge} />
            </>
          ) : (
            <div className="grid" style={{ gap: 12 }}>
              <div className="eyebrow">Challenges</div>
              <h3>Turn finals week into a race.</h3>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                Most goals in 7 days wins. Bragging rights only.
              </p>
              <Link href="/friends" className="btn small ghost" style={{ justifySelf: "start" }}>
                Start a challenge
              </Link>
            </div>
          )}
        </div>
        <div className="card fade-in">
          <div className="spread" style={{ marginBottom: 8 }}>
            <h3>Leaderboard</h3>
            <Link href="/friends" className="muted" style={{ fontSize: 14, fontWeight: 600 }}>
              See all →
            </Link>
          </div>
          <Leaderboard friends={social.data?.friends} limit={3} />
          {(social.data?.inbox.length ?? 0) > 0 && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>
                Cheers
              </div>
              <RecentCheers inbox={social.data!.inbox} />
            </div>
          )}
        </div>
      </section>

      <section className="dash">
        <div className="card fade-in">
          <h3 style={{ marginBottom: 16 }}>Balance · 30 days</h3>
          <Donut academic={split.academic} personal={split.personal} />
        </div>
        <div className="card fade-in">
          <h3 style={{ marginBottom: 16 }}>12-week consistency</h3>
          <Heatmap data={quarter} />
        </div>
      </section>
      <Inbox inbox={social.data?.inbox} onSeen={social.markSeen} />

      <button className="fab" onClick={() => setAdding(true)} aria-label="Add goal">
        <Icon name="plus" size={28} stroke={2.4} />
      </button>
      {adding && <GoalSheet onClose={() => setAdding(false)} />}
    </div>
  );
}

function Stat({ label, value, unit, brand }: { label: string; value: number; unit: string; brand?: boolean }) {
  return (
    <div className={`card stat ${brand ? "brand" : ""}`}>
      <span className="eyebrow">{label}</span>
      <div className="num">{value}</div>
      <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
        {unit}
      </div>
    </div>
  );
}
