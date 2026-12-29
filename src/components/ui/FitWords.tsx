"use client";

import { useEffect, useRef, useState } from "react";
import { canvasFont, loadType, monaFamily } from "@/lib/type";

type Setting = { rows: string[]; size: number; W: number; H: number };

/** Sets a phrase as large as its box allows, all lines at one size. The last line is pink. */
export function FitWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [set, setSet] = useState<Setting | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gone = false;
    const font = monaFamily();
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (gone || !W || !H) return;
      const c = document.createElement("canvas").getContext("2d")!;
      c.font = canvasFont(100, font);
      const words = text.split(" ");
      let best: Setting = { rows: [text], size: 0, W, H };
      for (let mask = 0; mask < 1 << (words.length - 1); mask++) {
        const rows = [words[0]];
        words.slice(1).forEach((w, i) => (mask & (1 << i) ? rows.push(w) : (rows[rows.length - 1] += ` ${w}`)));
        // the letters are set 3% tighter than the font's own spacing
        const wide = Math.max(...rows.map((r) => c.measureText(r).width - r.length * 3));
        const size = Math.min((W / wide) * 100 * 0.94, H / (rows.length * 1.02));
        if (size > best.size) best = { rows, size, W, H };
      }
      setSet(best);
    };
    const ro = new ResizeObserver(fit);
    loadType(font).then(() => !gone && ro.observe(el));
    return () => {
      gone = true;
      ro.disconnect();
    };
  }, [text]);
  return (
    <svg ref={ref} className={className} viewBox={set ? `0 0 ${set.W} ${set.H}` : undefined} role="img" aria-label={text}>
      {set?.rows.map((r, i) => (
        <text key={r} x="0" y={set.size * (0.8 + i * 1.02)} fontSize={set.size} fill={i === set.rows.length - 1 ? "var(--pink)" : "currentColor"}>{r}</text>
      ))}
    </svg>
  );
}
