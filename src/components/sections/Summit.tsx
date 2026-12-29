"use client";

import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { POP, drawFlag, drawMountain } from "@/components/art/mountain";
import { Title } from "@/components/ui/Title";
import { Cta } from "@/components/ui/Cta";
import { site } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Summit() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flag = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      const cv = canvas.current, fl = flag.current;
      const c = cv?.getContext("2d"), fc = fl?.getContext("2d");
      if (!cv || !fl || !c || !fc) return;
      const pink = getComputedStyle(document.documentElement).getPropertyValue("--pink").trim();
      const now = { p: reduced ? 1 : 0, up: reduced ? 1 : 0 };
      // seconds since the flag reached the top; the pop plays once per arrival
      let pop = -1, time = 0, px = 3, d = 1, raf = 0, last = 0;
      const mountain = () => drawMountain(c, cv.width, cv.height, now.p, pink);
      const cloth = () => drawFlag(fc, fl.width, fl.height, now.up, time, pop, pink, px * d);
      const loop = (t: number) => {
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        time += dt;
        if (pop >= 0 && (pop += dt) > POP) pop = -1;
        cloth();
        raf = requestAnimationFrame(loop);
      };
      const ro = new ResizeObserver(() => {
        px = cv.clientWidth < 700 ? 2 : 3;
        d = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(cv.clientWidth / px);
        cv.height = Math.round(cv.clientHeight / px);
        fl.width = Math.round(cv.clientWidth * d);
        fl.height = Math.round(cv.clientHeight * d);
        mountain();
        cloth();
      });
      ro.observe(cv);
      const io = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf);
        raf = 0;
        if (!e.isIntersecting || reduced) return;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      });
      io.observe(cv);
      if (!reduced) {
        const film = gsap.timeline({ paused: true });
        film.to(now, { p: 1, duration: 1.5, ease: "power2.out", onUpdate: mountain });
        film.to(now, { up: 1, duration: 0.9, ease: "back.out(1.2)", onComplete: () => (pop = 0) }, 0.95);
        // it plays at its own speed, and again on every visit
        ScrollTrigger.create({ trigger: cv, start: "top 62%", onEnter: () => film.restart() });
        ScrollTrigger.create({
          trigger: cv, start: "top bottom",
          onLeaveBack: () => {
            film.pause(0);
            now.p = now.up = 0;
            mountain();
          },
        });
      }
      return () => {
        ro.disconnect();
        io.disconnect();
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
        <div className="summit__view" aria-hidden>
          <canvas ref={canvas} />
          <canvas ref={flag} className="summit__flag" />
        </div>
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
