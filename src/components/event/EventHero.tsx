"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AccountBar } from "@/components/account/SiteHeader";
import { LiveArt } from "@/components/art/LiveArt";
import { Browse } from "@/components/ui/Browse";
import { Cta } from "@/components/ui/Cta";
import { feeOf, sampleDetails, teamOf } from "@/content/events";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useShown } from "@/lib/store";
import { whenShown } from "@/lib/trip";

gsap.registerPlugin(useGSAP);

export function EventHero({ index }: { index: number }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const e = useShown(index);
  const facts = [["When", e.when], ["Where", e.where], ["Team", teamOf(e)], ["Entry", feeOf(e)], ["Prize", e.prize]].filter((f): f is [string, string] => !!f[1]);
  useGSAP(
    () => {
      if (reduced) return;
      // only the name is held back; everything else can be read from the first frame
      const film = gsap.timeline({ paused: true });
      film.from("[data-c]", { yPercent: 112, duration: 0.95, ease: "expo.out", stagger: 0.028 }, 0);
      film.from("[data-up]", { y: 26, duration: 0.9, ease: "expo.out", stagger: 0.07 }, 0.1);
      const off = whenShown(() => film.play());
      const late = setTimeout(() => film.play(), 6000);
      return () => {
        off();
        clearTimeout(late);
      };
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
  return (
    <section ref={root} className="ev ink" aria-labelledby="event-name">
      <header className="ev__top">
        <Browse index={index} className="browse--fixed" />
        <AccountBar />
        <Image className="header__logo" src="/devfest/brand/devs.webp" alt="DEVS. Code. Coffee. Repeat." width={446} height={186} loading="eager" />
      </header>
      <div className="grid12 ev__main">
        <div className="ev__copy">
          <p className="ev__kind"><span className="tag">{e.kind}</span></p>
          <h1 id="event-name" className="ev__name">
            <span className="sr-only">{e.name}</span>
            <span aria-hidden>{e.name.split(" ").map((w, i) => <span key={i} className="ev__w">{[...w].map((c, k) => <span key={k} data-c>{c}</span>)}</span>)}</span>
          </h1>
          <p className="heading ev__tagline" data-up>{e.tagline}</p>
          <div data-up><Cta href="#register" /></div>
        </div>
        <div className="ev__art"><LiveArt index={index} /></div>
      </div>
      <dl className="ev__facts">
        {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {sampleDetails && <p className="ev__sample">Sample details. The final ones are on their way.</p>}
    </section>
  );
}
