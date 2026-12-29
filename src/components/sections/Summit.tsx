"use client";

import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { POP, drawMountain } from "@/components/art/mountain";
import { Title } from "@/components/ui/Title";
import { Cta } from "@/components/ui/Cta";
import { site } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Summit() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      const cv = canvas.current;
      const c = cv?.getContext("2d");
      if (!cv || !c) return;
      const pink = getComputedStyle(document.documentElement).getPropertyValue("--pink");
      let p = reduced ? 1 : 0;
      // seconds since the flag reached the top; the pop plays once per arrival
      let pop = -1, raf = 0, last = 0;
      const draw = () => drawMountain(c, cv.width, cv.height, p, pink, pop);
      const play = (now: number) => {
        pop += Math.min(0.05, (now - last) / 1000);
        last = now;
        if (pop > POP) pop = -1;
        draw();
        raf = pop >= 0 ? requestAnimationFrame(play) : 0;
      };
      let armed = true;
      const ro = new ResizeObserver(() => {
        const px = cv.clientWidth < 700 ? 2 : 3;
        cv.width = Math.round(cv.clientWidth / px);
        cv.height = Math.round(cv.clientHeight / px);
        draw();
      });
      ro.observe(cv);
      if (!reduced)
        ScrollTrigger.create({
          trigger: cv, start: "top 95%", end: "bottom 97%",
          onUpdate: (s) => {
            p = s.progress;
            if (p < 0.6) armed = true;
            if (p > 0.9 && armed) {
              armed = false;
              pop = 0;
              last = performance.now();
              if (!raf) raf = requestAnimationFrame(play);
            }
            draw();
          },
        });
      return () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
      };
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
  return (
    <>
      <section ref={root} className="summit ink" aria-label="See you at the summit">
        <div className="grid12 summit__copy">
          <Title lines={["See you at the summit"]} narrow={["See you at", "the summit"]} />
          <div><Cta /></div>
        </div>
        <canvas ref={canvas} aria-hidden />
      </section>
      <footer className="footer ink">
        <div className="grid12">
          <div><Image src="/brand/devs.webp" alt="DEVS" width={446} height={186} /></div>
          <address>
            <a className="link" href={`mailto:${site.email}`}>{site.email}</a>
            <a className="link" href={site.instagram.href} target="_blank" rel="noopener noreferrer">{site.instagram.label}</a>
          </address>
        </div>
      </footer>
    </>
  );
}
