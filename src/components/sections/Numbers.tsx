"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import gsap from "gsap";
import { Title } from "@/components/ui/Title";
import { brief } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Swarm } from "./swarm";

/** `u`: 0 the city stands, 1 the first figure is there, 2 the second, and so on. */
export type NumbersHandle = { seek: (u: number, centre?: { x: number; y: number }) => void };

/** Dots thrown out by the blast gather into one figure after another. */
export function Numbers({ ref }: { ref: Ref<NumbersHandle> }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swarm = useRef<Swarm | null>(null);
  const words = useRef<HTMLElement[]>([]);
  const playing = useRef(false);
  const seen = useRef(true);
  const letters = useRef<gsap.core.Tween | null>(null);
  const reduced = useReducedMotion();

  const say = (u: number) => {
    const at = Math.max(0, u - 1);
    root.current?.style.setProperty("visibility", u > 0 ? "visible" : "hidden");
    letters.current?.progress(gsap.utils.clamp(0, 1, (u - 0.76) / 0.24));
    words.current.forEach((w, i) => {
      const off = at - i, v = Math.max(0, 1 - Math.abs(off) / 0.42);
      w.style.opacity = v.toFixed(3);
      w.style.transform = `translateY(${(-off * 70).toFixed(1)}px)`;
      w.style.visibility = v && u > 0.7 ? "visible" : "hidden";
    });
  };
  useImperativeHandle(ref, () => ({
    seek: (u, centre) => {
      const s = swarm.current;
      if (s) {
        s.at = Math.max(0, u - 1);
        s.burst = Math.min(1, u);
        if (centre) s.centre = centre;
        playing.current = u > 0;
        if (u > 0 && seen.current) s.start();
        else s.stop();
      }
      say(u);
    },
  }));

  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv || reduced) return;
    words.current = [...el.querySelectorAll<HTMLElement>(".numbers__beat")];
    letters.current = gsap.fromTo(el.querySelectorAll(".numbers__beat--first [data-c], .numbers__beat--first .copy"), { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: "expo.out", stagger: 0.014, paused: true });
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-anton");
    const s = new Swarm(cv, brief.stats.map((x) => x.value), font);
    swarm.current = s;
    say(0);
    let gone = false;
    const ro = new ResizeObserver(() => !gone && s.resize(el.clientWidth, el.clientHeight));
    document.fonts.load(`40px ${font}`).finally(() => ro.observe(el));
    const io = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      if (seen.current && playing.current) s.start();
      else s.stop();
    });
    io.observe(el.parentElement!);
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      s.pointer = e.pointerType === "mouse" ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
    };
    const leave = () => (s.pointer = null);
    const stage = el.parentElement!;
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => {
      gone = true;
      s.dispose();
      io.disconnect();
      swarm.current = null;
      ro.disconnect();
      letters.current?.revert();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      el.removeAttribute("style");
      words.current.forEach((w) => w.removeAttribute("style"));
      words.current = [];
    };
  }, [reduced]);

  return (
    <section ref={root} className="numbers" id="about" aria-label={brief.line}>
      {!reduced && <canvas ref={canvas} aria-hidden />}
      <div className="numbers__beat numbers__beat--first">
        <Title lines={brief.lines} narrow={brief.narrow} manual />
        <p className="copy">{brief.copy}</p>
      </div>
      {brief.stats.map((s) => <p key={s.label} className="numbers__beat display"><span className={reduced ? undefined : "sr-only"}>{s.value} </span>{s.label}</p>)}
    </section>
  );
}
