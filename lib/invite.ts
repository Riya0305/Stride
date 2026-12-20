export interface Invite {
  code: string;
  from: string;
  major?: string;
}

const PENDING = "stride:pending-invite";

export function seatFor(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${String.fromCharCode(65 + (h % 12))}${(h % 18) + 1}`;
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin}/invite?c=${encodeURIComponent(code)}`;
}

export function savePendingInvite(i: Invite) {
  localStorage.setItem(PENDING, JSON.stringify(i));
}

export function readPendingInvite(): Invite | null {
  try {
    const raw = localStorage.getItem(PENDING);
    const i = raw ? (JSON.parse(raw) as Invite) : null;
    return i?.code ? i : null;
  } catch {
    return null;
  }
}

export function clearPendingInvite() {
  localStorage.removeItem(PENDING);
}
