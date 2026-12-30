"use client";

import Image from "next/image";
import Link from "next/link";
import { Btn } from "@/components/ui/Btn";
import Shuffle from "@/components/ui/Shuffle";
import { site } from "@/content/devfest";
import { useStore } from "@/lib/store";
import { Avatar } from "./Avatar";

/** The way in; once in, the inbox and the person. */
export function AccountBar() {
  const { ready, me, waiting } = useStore();
  return (
    <div className="acct" data-ready={ready}>
      {me && <Link href="/inbox" className="acct__inbox" aria-label={waiting ? `Inbox, ${waiting} new` : "Inbox"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 13.5h5l1.6 2.7h4.8l1.6-2.7h5M12 3v7.2M8.8 7.3 12 10.5l3.2-3.2M7.2 5.5H6.4L3 13.5V19a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 19v-5.5l-3.4-8h-.8" /></svg>
        {waiting > 0 && <b key={waiting}>{waiting}</b>}
      </Link>}
      {me
        ? <Link href="/profile" className="acct__me" aria-label={`Your profile, ${me.name}`}><Avatar mail={me.mail} /><span>{me.name}</span></Link>
        : <Btn href="/signin" tone="line" className="btn--small">Sign in</Btn>}
    </div>
  );
}

/** `home`: on the main page, whose links cut to its sections. */
export function SiteHeader({ home = false }: { home?: boolean }) {
  const logo = <Image className="header__logo" src="/brand/devs.webp" alt="DEVS. Code. Coffee. Repeat." width={446} height={186} loading="eager" />;
  return (
    <header className="header" data-home={home}>
      <nav aria-label="Main">
        {site.nav.map((n) => {
          const word = <Shuffle text={n.label} tag="span" className="nav__t" shuffleDirection="up" duration={0.28} stagger={0.02} shuffleTimes={1} animationMode="evenodd" triggerOnHover respectReducedMotion />;
          return home && n.href.startsWith("/#")
            ? <a key={n.href} className="link" href={n.href.slice(1)} aria-label={n.label}>{word}</a>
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
