"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { events } from "@/content/events";
import { browseEvents } from "@/lib/trip";

/** Back to all events. `index`: the event whose page this is on; the glass returns into its card. */
export function Browse({ index, className = "" }: { index?: number; className?: string }) {
  // while reading down it steps aside; the first scroll back up brings it in again
  const [away, setAway] = useState(false);
  useEffect(() => {
    let y = window.scrollY;
    const on = () => {
      const d = window.scrollY - y;
      if (Math.abs(d) < 6) return;
      y = window.scrollY;
      setAway(d > 0 && y > 160);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <Link
      data-away={away}
      href="/#events" className={`browse ${className}`}
      onNavigate={(e) => {
        if (index === undefined) return;
        e.preventDefault();
        browseEvents(index);
      }}
    >
      {/* the twelve, small; the one this page belongs to is pink */}
      <span className="browse__map" aria-hidden>{events.map((e, i) => <i key={e.slug} data-here={i === index} style={{ "--k": (i % 4) + Math.floor(i / 4) } as React.CSSProperties} />)}</span>
      <span className="browse__t"><span>Browse events</span><span aria-hidden>All twelve</span></span>
    </Link>
  );
}
