"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Title } from "@/components/ui/Title";
import { brief } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Swarm } from "./swarm";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const BEATS = brief.stats.length + 1;
/** Share of a beat that holds still before the dots leave for the next figure. */
const HOLD = 0.42;

/** The view stands still while the scroll turns one swarm of dots into each figure in turn. */
export function Numbers() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      const el = root.current, cv = canvas.current;
      if (!el || !cv || reduced) return;
      const stage = cv.parentElement!;
      const words = gsap.utils.toArray<HTMLElement>(".numbers__beat", el);
      const font = getComputedStyle(document.documentElement).getPropertyValue("--font-anton");
      const swarm = new Swarm(cv, brief.stats.map((s) => s.value), font);
      const say = (at: number) =>
        words.forEach((w, i) => {
          const off = at - i, v = Math.max(0, 1 - Math.abs(off) / 0.3);
          w.style.opacity = v.toFixed(3);
          w.style.transform = `translateY(${(-off * 90).toFixed(1)}px)`;
          w.style.visibility = v ? "visible" : "hidden";
        });
      say(0);
      let gone = false;
      const ro = new ResizeObserver(() => !gone && swarm.resize(stage.clientWidth, stage.clientHeight));
      document.fonts.load(`40px ${font}`).finally(() => ro.observe(stage));
      ScrollTrigger.create({ trigger: el, start: "top 90%", end: "top top", onUpdate: (s) => (swarm.gather = s.progress) });
      ScrollTrigger.create({
        trigger: el, start: "top top", end: "bottom bottom",
        onUpdate: (s) => {
          const u = Math.min(s.progress * BEATS, BEATS - 0.001), k = Math.floor(u);
          const at = k + (k < BEATS - 1 ? Math.max(0, (u - k - HOLD) / (1 - HOLD)) : 0);
          swarm.at = at;
          say(at);
        },
      });
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? swarm.start() : swarm.stop()));
      io.observe(stage);
      const move = (e: PointerEvent) => {
        const r = stage.getBoundingClientRect();
        swarm.pointer = e.pointerType === "mouse" ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
      };
      const leave = () => (swarm.pointer = null);
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerleave", leave);
      return () => {
        gone = true;
        swarm.stop();
        ro.disconnect();
        io.disconnect();
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", leave);
        words.forEach((w) => w.removeAttribute("style"));
      };
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
  return (
    <section ref={root} className="numbers ink" id="about" data-still={reduced} style={{ "--beats": BEATS } as React.CSSProperties} aria-label={brief.line}>
      <div className="numbers__stage">
        {!reduced && <canvas ref={canvas} aria-hidden />}
        <div className="numbers__beat numbers__beat--first">
          <Title lines={brief.lines} narrow={brief.narrow} />
          <p className="copy">{brief.copy}</p>
        </div>
        {brief.stats.map((s) => (
          <p key={s.label} className="numbers__beat heading">
            <span className={reduced ? "display" : "sr-only"}>{s.value} </span>{s.label}
          </p>
        ))}
      </div>
    </section>
  );
}
