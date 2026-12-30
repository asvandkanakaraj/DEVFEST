"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import TargetCursor from "@/components/ui/TargetCursor";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { acts } from "@/lib/acts";
import { scroller } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Smooth scrolling, the progress bar and the reticle cursor. Mounted after the sections. */
export function Shell() {
  const bar = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({
      lerp: 0.11,
      virtualScroll: ({ event, deltaY }) => {
        if (event.type.includes("touch") || event.ctrlKey || !acts.blocks(event.timeStamp, deltaY)) return true;
        if (event.cancelable) event.preventDefault();
        return false;
      },
    });
    scroller.lenis = lenis;
    // a link to a section cuts to it, behind a short fade; it never winds through what lies between
    const link = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      const to = a && document.getElementById(a.hash.slice(1));
      if (!a || !to || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      history.replaceState(history.state, "", a.hash);
      if (acts.leap(to)) document.querySelector("main")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      else lenis.scrollTo(to, { duration: 0.9 });
    };
    document.addEventListener("click", link);
    const quiet = acts.listen();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      quiet();
      document.removeEventListener("click", link);
      gsap.ticker.remove(tick);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, [reduced]);

  useGSAP(() => {
    gsap.to(bar.current, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  });

  return (
    <>
      <div ref={bar} className="progress" aria-hidden />
      {!reduced && <TargetCursor targetSelector="a.btn, button.btn, .header a, summary, .link, .ecard__hit, .browse, .pick label, .quiet, .google, .footer address a" cursorColor="#fc2d92" hideDefaultCursor={false} spinDuration={0} dotSize={0} size={26} cornerSize={9} thickness={2} parallaxOn={false} blendMode="normal" />}
    </>
  );
}
