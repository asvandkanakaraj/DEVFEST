"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Movement for the lower part of an event's page. Headings and rounds slide in, the pass is printed, rules draw
 * themselves. It only moves things: no text is ever faded out or waits to be read.
 */
export function Motion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const each = (sel: string, vars: (el: HTMLElement, i: number) => gsap.TweenVars, start = "top 92%") =>
          gsap.utils.toArray<HTMLElement>(sel, root.current).forEach((el, i) => gsap.from(el, { ease: "expo.out", duration: 1, scrollTrigger: { trigger: el.parentElement!, start }, ...vars(el, i) }));
        each(".display", () => ({ x: -70, skewX: -9 }));
        each(".ev__lead", () => ({ y: 40 }));
        each(".ev__rounds li", (_, i) => ({ x: 90 + i * 40, delay: i * 0.08, duration: 1.1 }));
        each(".pass", () => ({ y: 120, rotate: 5, duration: 1.3 }));
        gsap.from(gsap.utils.toArray(".ev__rounds li", root.current), { "--draw": 0, duration: 1, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: ".ev__rounds", start: "top 92%" } });
        gsap.utils.toArray<HTMLElement>(".ev__list", root.current).forEach((l) =>
          gsap.from(l.children, { "--draw": 0, duration: 0.9, ease: "power3.out", stagger: 0.09, scrollTrigger: { trigger: l, start: "top 92%" } }));
      });
    },
    { scope: root },
  );
  return <div ref={root}>{children}</div>;
}
