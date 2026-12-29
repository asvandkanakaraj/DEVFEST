"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Section title. Words take turns between light and wide, and heavy and narrow with the letters
 * touching. Every line fills the width exactly, and all capitals keep tops and bottoms level, as if
 * written between two ruled lines. `lines` is the setting for wide screens, `narrow` for phones.
 */
export function Title({ lines, narrow = lines, className = "" }: { lines: string[]; narrow?: string[]; className?: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  useGSAP(
    () => {
      const el = root.current!;
      const fit = () =>
        el.querySelectorAll<HTMLElement>(".title__line").forEach((l) => {
          const inner = l.firstElementChild as HTMLElement;
          if (!l.clientWidth) return;
          inner.style.fontSize = "100px";
          inner.style.fontSize = `${((100 * l.clientWidth) / inner.getBoundingClientRect().width).toFixed(2)}px`;
        });
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      document.fonts.ready.then(fit);
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(el.querySelectorAll("[data-c]"), {
          yPercent: 115, duration: 0.9, ease: "expo.out", stagger: { each: 0.022, from: "start" },
          scrollTrigger: { trigger: el, start: "top 84%", toggleActions: "play none none reset" },
        });
      });
      return () => ro.disconnect();
    },
    { scope: root },
  );
  const set = (ls: string[], kind: string) => {
    let n = 0;
    return (
      <span className={`title__set title__set--${kind}`} aria-hidden>
        {ls.map((l) => (
          <span key={l} className="title__line">
            <span>
              {l.split(" ").map((w, i) => (
                <span key={i} className={`title__w title__w--${n++ % 2 ? "tight" : "wide"}`}>
                  {[...w].map((c, k) => <span key={k} data-c>{c}</span>)}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    );
  };
  return (
    <h2 ref={root} className={`title ${className}`}>
      <span className="sr-only">{lines.join(" ")}</span>
      {set(lines, "wide")}
      {set(narrow, "narrow")}
    </h2>
  );
}
