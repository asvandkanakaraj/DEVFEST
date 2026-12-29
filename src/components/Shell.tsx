"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import TargetCursor from "@/components/ui/TargetCursor";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { acts, glide } from "@/lib/acts";
import { scroller } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Smooth scrolling, the progress bar and the reticle cursor. Mounted after the sections. */
export function Shell() {
  const bar = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({
      anchors: glide, lerp: 0.11,
      virtualScroll: ({ event, deltaY }) => {
        if (event.type.includes("touch") || event.ctrlKey || !acts.blocks(event.timeStamp, deltaY)) return true;
        if (event.cancelable) event.preventDefault();
        return false;
      },
    });
    scroller.lenis = lenis;
    const quiet = acts.listen();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      quiet();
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
      {!reduced && <TargetCursor targetSelector="a.btn, button.btn, .header a, summary, .link, .ecard__hit" cursorColor="#fc2d92" hideDefaultCursor={false} spinDuration={0} dotSize={0} size={26} cornerSize={9} thickness={2} parallaxOn={false} blendMode="normal" />}
    </>
  );
}
