"use client";

import Image from "next/image";
import Link from "next/link";
import Shuffle from "@/components/ui/Shuffle";
import { site } from "@/content/devfest";
import { useStore } from "@/lib/store";
import { Avatar } from "./Avatar";

/** The inbox, and the way in or the person who is in. */
export function AccountBar() {
  const { ready, me, waiting } = useStore();
  return (
    <div className="acct" data-ready={ready}>
      <Link href="/inbox" className="acct__inbox" aria-label={waiting ? `Inbox, ${waiting} new` : "Inbox"}>
        <svg viewBox="0 0 16 14" shapeRendering="crispEdges" fill="currentColor" aria-hidden><path d="M0 0h16v14H0zM2 2v1h1v1h1v1h1v1h1v1h4V6h1V5h1V4h1V3h1V2zM2 5v7h12V5h-1v1h-1v1h-1v1h-1v1H6V8H5V7H4V6H3V5z" fillRule="evenodd" /></svg>
        {waiting > 0 && <b key={waiting}>{waiting}</b>}
      </Link>
      {me
        ? <Link href="/profile" className="acct__me" aria-label={`Your profile, ${me.name}`}><Avatar mail={me.mail} /><span>{me.name}</span></Link>
        : <Link href="/signin" className="acct__in">Sign in</Link>}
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
