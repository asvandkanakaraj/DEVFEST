"use client";

import { useEffect, useRef } from "react";
import { PixelBoard } from "@/components/art/pixel-board";
import { Title } from "@/components/ui/Title";
import { faq } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function Faq() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<PixelBoard | null>(null);
  const open = useRef(-1);
  const reduced = useReducedMotion();
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const b = new PixelBoard(cv, getComputedStyle(document.documentElement).getPropertyValue("--pink").trim());
    board.current = b;
    b.show(open.current + 1);
    const ro = new ResizeObserver(() => b.resize(cv.clientWidth));
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduced ? b.start() : b.stop()));
    io.observe(cv);
    return () => {
      ro.disconnect();
      io.disconnect();
      b.stop();
      board.current = null;
    };
  }, [reduced]);
  const toggle = (i: number, on: boolean) => {
    // the question that closes reports after the one that opened
    if (on) open.current = i;
    else if (open.current === i) open.current = -1;
    board.current?.show(open.current + 1);
  };
  return (
    <section className="section cream faq" id="faq" aria-label="Good to know">
      <div className="grid12">
        <Title lines={["Good to know"]} narrow={["Good", "to know"]} />
        <div className="faq__board" aria-hidden><canvas ref={canvas} /></div>
        <div className="faq__list">
          {faq.map((f, i) => (
            <details key={f.q} name="faq" onToggle={(e) => toggle(i, e.currentTarget.open)}>
              <summary><span>{f.q}</span><i aria-hidden /></summary>
              <p className="copy">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
