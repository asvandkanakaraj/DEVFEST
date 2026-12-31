"use client";

import Image from "next/image";
import Link from "next/link";
import Shuffle from "@/components/ui/Shuffle";
import { site } from "@/content/devfest";
import { onMainSite } from "@/lib/api";
import { useSession } from "@/lib/store";
import { Avatar } from "./Avatar";

/** The inbox and the person, once signed in. Both live on the main website. */
export function AccountBar() {
  const { user, unread } = useSession();
  if (!user) return null;
  return (
    <div className="acct">
      <a href="/profile/" className="acct__inbox" aria-label={unread ? `Inbox, ${unread} new` : "Inbox"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 13.5h5l1.6 2.7h4.8l1.6-2.7h5M12 3v7.2M8.8 7.3 12 10.5l3.2-3.2M7.2 5.5H6.4L3 13.5V19a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 19v-5.5l-3.4-8h-.8" /></svg>
        {unread > 0 && <b key={unread}>{unread}</b>}
      </a>
      <a href="/profile/" className="acct__me" aria-label={`Your profile, ${user.name}`}><Avatar mail={user.email} /><span>{user.name}</span></a>
    </div>
  );
}

/** `home`: on the main page, whose links cut to its sections. */
export function SiteHeader({ home = false }: { home?: boolean }) {
  const logo = <Image className="header__logo" src="/devfest/brand/devs.webp" alt="DEVS. Code. Coffee. Repeat." width={446} height={186} loading="eager" />;
  return (
    <header className="header" data-home={home}>
      <nav aria-label="Main">
        {site.nav.map((n) => {
          const word = <Shuffle text={n.label} tag="span" className="nav__t" shuffleDirection="up" duration={0.28} stagger={0.02} shuffleTimes={1} animationMode="evenodd" triggerOnHover respectReducedMotion />;
          return onMainSite(n.href) || (home && n.href.startsWith("/#"))
            ? <a key={n.href} className="link" href={home && n.href.startsWith("/#") ? n.href.slice(1) : n.href} aria-label={n.label}>{word}</a>
            : <Link key={n.href} className="link" href={n.href} aria-label={n.label}>{word}</Link>;
        })}
      </nav>
      <div className="header__end">
        <AccountBar />
        {home ? logo : <Link href="/" aria-label="DevFest home">{logo}</Link>}
      </div>
    </header>
  );
}
