import "server-only";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Summary, UserState } from "./goals";
import { COOKIE, readSession } from "./session";
import { forgetDevices, pushTo } from "./push";
import { REACTIONS, type Challenge, type ChallengeView, type FriendView, type Reaction, type ReactionKind, type SocialData } from "./social-types";

export interface UserRecord {
  state: UserState;
  summary: Summary;
  updatedAt: number;
}

const rid = (n = 9) => randomBytes(n).toString("base64url");

/** The signed-in person, or null. Creates their id the first time. */
export async function currentUser(): Promise<{ email: string; id: string } | null> {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  if (!email) return null;
  let id = await db.get<string>(`uid:${email}`);
  if (!id) {
    id = rid();
    await db.set(`uid:${email}`, id);
  }
  return { email, id };
}

export const getUser = (id: string) => db.get<UserRecord>(`user:${id}`);
export const saveUser = (id: string, rec: UserRecord) => db.set(`user:${id}`, rec);

async function list(key: string): Promise<string[]> {
  return (await db.get<string[]>(key)) ?? [];
}
async function addTo(key: string, value: string) {
  const l = await list(key);
  if (!l.includes(value)) await db.set(key, [...l, value]);
}
async function removeFrom(key: string, value: string) {
  await db.set(
    key,
    (await list(key)).filter((v) => v !== value),
  );
}

export const friendsOf = (id: string) => list(`friends:${id}`);
export async function areFriends(a: string, b: string) {
  return (await friendsOf(a)).includes(b);
}

export async function befriend(a: string, b: string) {
  if (a === b) return;
  await addTo(`friends:${a}`, b);
  await addTo(`friends:${b}`, a);
}

export async function unfriend(a: string, b: string) {
  await removeFrom(`friends:${a}`, b);
  await removeFrom(`friends:${b}`, a);
  if ((await db.get<string>(`buddy:${a}`)) === b) await db.set(`buddy:${a}`, null);
  if ((await db.get<string>(`buddy:${b}`)) === a) await db.set(`buddy:${b}`, null);
}

// ---------- invites ----------

export async function myInviteCode(id: string): Promise<string> {
  let code = await db.get<string>(`mycode:${id}`);
  if (!code) {
    code = rid(6);
    await db.set(`mycode:${id}`, code);
    await db.set(`invite:${code}`, id);
  }
  return code;
}

export const inviterFor = (code: string) => db.get<string>(`invite:${code}`);

// ---------- reactions & nudges ----------

export async function sendReaction(from: string, to: string, kind: ReactionKind, text?: string, fallbackName?: string): Promise<string | null> {
  const inbox = (await db.get<Reaction[]>(`inbox:${to}`)) ?? [];
  if (kind === "nudge" && inbox.some((r) => r.from === from && r.kind === "nudge" && Date.now() - r.at < 12 * 3600_000)) {
    return "You already nudged them today.";
  }
  const sender = await getUser(from);
  const r: Reaction = { id: rid(6), from, fromName: sender?.summary.name || fallbackName || "A friend", kind, at: Date.now(), seen: false, text };
  await db.set(`inbox:${to}`, [r, ...inbox].slice(0, 50));
  await pushTo(to, ...pushText(r));
  return null;
}

function pushText(r: Reaction): [string, string] {
  const name = r.fromName;
  switch (r.kind) {
    case "nudge":
      return [`${name} nudged you 👀`, "Your list is waiting. Go get a check in."];
    case "challenge":
      return [`${name} started a challenge 🏁`, r.text ?? "Open Stride to join in."];
    default: {
      const re = REACTIONS.find((x) => x.kind === r.kind);
      return [`${name} sent you ${re?.emoji ?? "🔥"}`, r.text ?? re?.label ?? "Keep going!"];
    }
  }
}

export async function markSeen(id: string) {
  const inbox = (await db.get<Reaction[]>(`inbox:${id}`)) ?? [];
  await db.set(
    `inbox:${id}`,
    inbox.map((r) => ({ ...r, seen: true })),
  );
}

// ---------- buddies ----------

export const setBuddy = (id: string, buddy: string | null) => db.set(`buddy:${id}`, buddy);

// ---------- challenges ----------

export async function createChallenge(c: Omit<Challenge, "id">): Promise<Challenge> {
  const ch: Challenge = { ...c, id: rid(6) };
  await db.set(`ch:${ch.id}`, ch);
  for (const m of ch.members) await addTo(`mych:${m}`, ch.id);
  return ch;
}

export async function leaveChallenge(id: string, cid: string) {
  const ch = await db.get<Challenge>(`ch:${cid}`);
  await removeFrom(`mych:${id}`, cid);
  if (ch) await db.set(`ch:${cid}`, { ...ch, members: ch.members.filter((m) => m !== id) });
}

function countFor(rec: UserRecord | null, ch: Challenge): number {
  if (!rec) return 0;
  const { goals, done } = rec.state;
  let n = 0;
  for (const [day, ids] of Object.entries(done)) {
    if (day < ch.start || day > ch.end) continue;
    for (const gid of ids) {
      if (ch.metric === "all") n++;
      else if (goals.find((g) => g.id === gid)?.category === ch.metric) n++;
    }
  }
  return n;
}

// ---------- everything the Friends page needs ----------

export async function socialFor(id: string): Promise<SocialData> {
  const [friendIds, mine, inbox, chIds] = await Promise.all([
    friendsOf(id),
    db.get<string>(`buddy:${id}`),
    db.get<Reaction[]>(`inbox:${id}`),
    list(`mych:${id}`),
  ]);

  const friends: FriendView[] = [];
  for (const fid of friendIds) {
    const [rec, theirs] = await Promise.all([getUser(fid), db.get<string>(`buddy:${fid}`)]);
    if (!rec) continue;
    const s = rec.summary;
    const buddy = mine === fid && theirs === id ? "mutual" : mine === fid ? "mine" : theirs === id ? "theirs" : null;
    friends.push({
      id: fid,
      name: s.name,
      major: s.major,
      weekPoints: s.weekPoints,
      streak: s.streak,
      todayKey: s.todayKey,
      todayDone: s.today.filter((t) => t.done).length,
      todayDue: s.today.length,
      buddy,
      today: buddy === "mutual" ? s.today : undefined,
    });
  }

  const challenges: ChallengeView[] = [];
  const names = new Map<string, string>(friends.map((f) => [f.id, f.name]));
  for (const cid of chIds) {
    const ch = await db.get<Challenge>(`ch:${cid}`);
    if (!ch) continue;
    const people = [];
    for (const m of ch.members) {
      const rec = await getUser(m);
      people.push({ id: m, name: m === id ? "You" : names.get(m) ?? rec?.summary.name ?? "Someone", count: countFor(rec, ch), me: m === id });
    }
    people.sort((a, b) => b.count - a.count);
    challenges.push({ ...ch, people });
  }
  challenges.sort((a, b) => b.end.localeCompare(a.end));

  return { me: id, friends, inbox: inbox ?? [], challenges };
}

// ---------- deleting an account ----------

/** Wipes everything about a person: goals, friendships, challenges, invites, devices. */
export async function deleteAccount(email: string, id: string) {
  for (const f of await friendsOf(id)) await unfriend(id, f);
  for (const cid of await list(`mych:${id}`)) await leaveChallenge(id, cid);
  const code = await db.get<string>(`mycode:${id}`);
  if (code) await db.set(`invite:${code}`, null);
  for (const key of [`user:${id}`, `friends:${id}`, `inbox:${id}`, `buddy:${id}`, `mych:${id}`, `mycode:${id}`]) await db.set(key, null);
  await forgetDevices(id);
  await db.set(`otp:${email}`, null);
  await db.set(`uid:${email}`, null);
}
