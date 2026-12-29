"use client";

import { useEffect, useRef } from "react";
import { brief } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { STEP, acts } from "@/lib/acts";
import { Hero, type HeroHandle } from "./Hero";
import { Numbers, type NumbersHandle } from "./Numbers";

/** Seconds of the blast, and of each change of figure after it. */
const BLAST = 3.5, CHANGE = 1.15;

/** One still view: the city, the blast that ends it, and the dots that come out of the blast. */
export function Opening() {
  const root = useRef<HTMLDivElement>(null);
  const hero = useRef<HeroHandle>(null);
  const numbers = useRef<NumbersHandle>(null);
  const reduced = useReducedMotion();
  const n = brief.stats.length;
  useEffect(() => {
    if (reduced || !root.current) return;
    return acts.add({
      el: root.current,
      stops: [{ u: 0, sec: 0 }, { u: 1, sec: BLAST }, ...brief.stats.map((_, i) => ({ u: i + 2, sec: CHANGE }))],
      seek: (u) => {
        const centre = hero.current?.seek(Math.min(1, u));
        numbers.current?.seek(u, centre);
      },
    });
  }, [reduced]);
  return (
    <div ref={root} className="opening" data-still={reduced} style={{ "--run": `${(n + 1) * STEP * 100}svh` } as React.CSSProperties}>
      <div className="opening__stage">
        <Hero ref={hero} />
        <Numbers ref={numbers} />
      </div>
    </div>
  );
}
