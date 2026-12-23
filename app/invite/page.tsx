"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Shell";
import { Ticket } from "@/components/Ticket";
import { useAuth } from "@/lib/auth";
import { savePendingInvite } from "@/lib/invite";
import { useStore } from "@/lib/store";
import { acceptInvite } from "@/lib/useSocial";

function InviteInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { email: phone } = useAuth();
  const { profile } = useStore();
  const code = params.get("c") ?? "";
  const [from, setFrom] = useState<{ name: string; major?: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) return setError("This invite link is missing its code.");
    fetch(`/api/invite?c=${encodeURIComponent(code)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setFrom(d);
      })
      .catch((e) => setError(e.message || "Couldn't open this invite."));
  }, [code]);

  async function accept() {
    if (!from) return;
    if (phone && profile) {
      setBusy(true);
      const r = await acceptInvite(code, profile.name);
      setBusy(false);
      if (!r.ok) return setError(r.error ?? "");
      router.push("/friends");
    } else {
      savePendingInvite({ code, from: from.name, major: from.major });
      router.push("/signin");
    }
  }

  return (
    <div
      className="invite-page"
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "radial-gradient(1200px 600px at 50% -10%, color-mix(in srgb, var(--accent) 25%, transparent), transparent)",
      }}
    >
      <div className="grid fade-in" style={{ gap: 28, justifyItems: "center", width: "100%", maxWidth: 560 }}>
        <Logo />
        {from ? (
          <>
            <div className="eyebrow">You've got a ticket</div>
            <Ticket from={from.name} major={from.major} />
            <div className="grid" style={{ gap: 10, justifyItems: "center", textAlign: "center" }}>
              <button className="btn" onClick={accept} disabled={busy} style={{ padding: "16px 28px", fontSize: 17 }}>
                Accept invite <Icon name="arrow" size={18} />
              </button>
              <p className="muted" style={{ fontSize: 13, margin: 0, maxWidth: 360 }}>
                {phone && profile ? `You'll join ${from.name}'s crew.` : "Sign up with your email in about a minute. It's free."}
              </p>
            </div>
          </>
        ) : error ? (
          <div className="empty">{error}</div>
        ) : (
          <div className="muted">Opening your ticket…</div>
        )}
      </div>
    </div>
  );
}

export default function InvitePage() {
  return (
    <Suspense>
      <InviteInner />
    </Suspense>
  );
}
