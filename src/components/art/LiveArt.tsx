"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { trip } from "@/lib/trip";
import { traceEventArt } from "./event-art";

const W = 1120, H = 728, WEIGHT = 5;

/** The event's drawing, large: it draws itself, then a pink light keeps running along its lines. */
export function LiveArt({ index, className }: { index: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const pink = getComputedStyle(document.documentElement).getPropertyValue("--pink").trim();
    const layer = () => {
      const l = document.createElement("canvas");
      l.width = W;
      l.height = H;
      return l.getContext("2d")!;
    };
    const lines = layer(), light = layer();
    // flown in by the glass, it is already drawn
    let t = reduced || trip.covered ? 9 : 0, drawn = -1, raf = 0, last = 0;
    const paint = () => {
      const p = Math.min(1, t / 2.2);
      if (p !== drawn) traceEventArt(lines, index, WEIGHT, "#fff", { upTo: 1 - (1 - p) ** 2 });
      drawn = p;
      c.clearRect(0, 0, W, H);
      c.drawImage(lines.canvas, 0, 0);
      if (reduced || p < 1) return;
      traceEventArt(light, index, WEIGHT + 2, pink, { run: t * 62 });
      c.drawImage(light.canvas, 0, 0);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 30) return;
      t += Math.min(0.06, (now - last) / 1000);
      last = now;
      paint();
    };
    paint();
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (e.isIntersecting && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(c.canvas);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [index, reduced]);
  return <canvas ref={ref} width={W} height={H} className={className} data-hero-art aria-hidden />;
}
