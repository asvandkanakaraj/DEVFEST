"use client";

import { useEffect, useRef, useState } from "react";
import { canvasFont, loadVoices, monaFamily, type Voice } from "@/lib/voices";

type Line = { text: string; size: number; y: number; voice: Voice };

/**
 * Sets a phrase as a solid block: every line is as wide as the box, so short words come out tall and
 * long ones low, and the whole fills the height. Lines take turns between the two voices. The line breaks that need the least stretching win.
 */
export function FitWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [set, setSet] = useState<{ lines: Line[]; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gone = false;
    const font = monaFamily();
    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      if (gone || !width) return;
      const c = document.createElement("canvas").getContext("2d")!;
      c.font = canvasFont("tight", 100, font);
      const cap = c.measureText("H").actualBoundingBoxAscent / 100;
      const words = text.toUpperCase().split(" ");
      const want = (100 * height) / width;
      let best: { lines: Line[]; h: number } | null = null, miss = Infinity;
      for (let mask = 0; mask < 1 << (words.length - 1); mask++) {
        const rows = [words[0]];
        words.slice(1).forEach((w, i) => (mask & (1 << i) ? rows.push(w) : (rows[rows.length - 1] += ` ${w}`)));
        let y = 0;
        const lines = rows.map((r, k): Line => {
          // the last line is always the heavy one
          const voice = (rows.length - k) % 2 ? "tight" : "wide";
          c.font = canvasFont(voice, 100, font);
          const size = 100 / (c.measureText(r).width / 100);
          y += size * cap + (y ? 3 : 0);
          return { text: r, size, y, voice };
        });
        // fill the box, but keep a short word from towering over the rest
        const sizes = lines.map((l) => l.size);
        const off = Math.abs(Math.log(y / want)) + 0.45 * Math.log(Math.max(...sizes) / Math.min(...sizes));
        if (off < miss) {
          miss = off;
          best = { lines, h: y };
        }
      }
      setSet(best);
    };
    const ro = new ResizeObserver(fit);
    loadVoices(font).then(() => !gone && ro.observe(el));
    return () => {
      gone = true;
      ro.disconnect();
    };
  }, [text]);
  return (
    <svg ref={ref} className={className} viewBox={`0 0 100 ${set?.h ?? 100}`} preserveAspectRatio="none" role="img" aria-label={text}>
      {set?.lines.map((l, i) => (
        <text key={l.text} className={`v-${l.voice}`} x="0" y={l.y} fontSize={l.size} textLength="100" lengthAdjust="spacingAndGlyphs" fill={i === set.lines.length - 1 ? "var(--pink)" : "currentColor"}>{l.text}</text>
      ))}
    </svg>
  );
}
