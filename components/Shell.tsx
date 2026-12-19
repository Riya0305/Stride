"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearPendingInvite, readPendingInvite } from "@/lib/invite";
import { acceptInvite } from "@/lib/useSocial";
import { Landing } from "./Landing";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { Ambient } from "./Ambient";
import { SignIn } from "./SignIn";
import { Icon } from "./Icon";
import { Onboarding } from "./Onboarding";

const NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/goals", label: "Goals", icon: "target" },
  { href: "/friends", label: "Friends", icon: "trophy" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">
        <Icon name="arrow" size={18} stroke={2.6} />
      </span>
      Stride
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const { ready, profile, theme, sync } = useStore();
  const path = usePathname();
  const router = useRouter();
  const [joined, setJoined] = useState("");

  // finish a ticket invite once the new account has been saved
  useEffect(() => {
    if (!ready || !profile || sync !== "saved") return;
    const invite = readPendingInvite();
    if (!invite) return;
    clearPendingInvite();
    acceptInvite(invite.code, profile.name).then((r) => {
      if (r.ok) setJoined(`You're on ${invite.from}'s leaderboard now 🎟️`);
    });
  }, [ready, profile, sync]);
  useEffect(() => {
    if (!joined) return;
    const t = setTimeout(() => setJoined(""), 4000);
    return () => clearTimeout(t);
  }, [joined]);
  useEffect(() => {
    if (auth.email && path === "/signin") router.replace("/");
  }, [auth.email, path, router]);

  if (!auth.ready) return null;
  const bg = <Ambient theme={theme} />;
  if (path === "/invite")
    return (
      <>
        {bg}
        {children}
      </>
    );
  if (!auth.email)
    return (
      <>
        {bg}
        {path === "/signin" ? <SignIn /> : <Landing />}
      </>
    );
  if (!ready) return null;
  if (!profile)
    return (
      <>
        {bg}
        <Onboarding />
      </>
    );

  return (
    <>
    {bg}
    <div className="app">
      <aside className="sidebar">
        <Logo />
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`nav-link ${path === n.href ? "active" : ""}`}>
            <Icon name={n.icon} />
            {n.label}
          </Link>
        ))}
        <div style={{ marginTop: "auto", padding: "0 10px" }} className="muted">
          <div style={{ fontWeight: 600, color: "var(--ink)" }}>{profile.name}</div>
          <div style={{ fontSize: 13 }}>{profile.major}</div>
        </div>
      </aside>
      <main className="main">{children}</main>
      <nav className="tabbar">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={path === n.href ? "active" : ""}>
            <Icon name={n.icon} />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
    {joined && <div className="toast">{joined}</div>}
    </>
  );
}
