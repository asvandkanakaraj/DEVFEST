"use client";

import { useEffect, useRef } from "react";
import { drawEventArt } from "./event-art";

export function EventArt({ index, color, className }: { index: number; color?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    x.clearRect(0, 0, c.width, c.height);
    drawEventArt(x, index, 0, 0, c.width, c.height, color);
  }, [index, color]);
  return <canvas ref={ref} width={800} height={520} className={className} aria-hidden />;
}
