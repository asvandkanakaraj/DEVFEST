"use client";

import Link from "next/link";
import { useRef } from "react";
import { EventArt } from "@/components/art/EventArt";
import { Arrow } from "@/components/ui/Btn";
import { events, hrefOf, type FestEvent } from "@/content/events";
import { openEvent } from "@/lib/trip";

type Hooks = { onFocus?: () => void; onHover?: (i: number) => void };

function Card({ e, i, onFocus, onHover }: { e: FestEvent; i: number } & Hooks) {
  const li = useRef<HTMLLIElement>(null);
  return (
    <li ref={li} className="ecard" style={{ "--i": i } as React.CSSProperties}>
      <Link
        href={hrefOf(i)} className="ecard__hit" aria-label={`${e.name}. ${e.kind}: ${e.tagline}. View event`}
        onPointerEnter={(ev) => ev.pointerType === "mouse" && onHover?.(i)}
        onPointerLeave={() => onHover?.(-1)}
        onFocus={(ev) => ev.currentTarget.matches(":focus-visible") && onFocus?.()}
        onNavigate={(ev) => {
          ev.preventDefault();
          openEvent(i, li.current!);
        }}
      >
        <EventArt index={i} weight={5} className="ecard__art" />
        <span className="ecard__foot">
          <span><span className="ecard__name">{e.name}</span><span className="ecard__line">{e.kind === "Workshop" ? <em>Workshop</em> : e.tagline}</span></span>
          <Arrow />
        </span>
      </Link>
    </li>
  );
}

/** Twelve plain black cards on one view. `onFocus`: a card was reached with the keyboard. */
export function EventCards({ style, ...hooks }: { style?: React.CSSProperties } & Hooks) {
  return <ul id="events-cards" className="ecards__grid" style={style}>{events.map((e, i) => <Card key={e.name} e={e} i={i} {...hooks} />)}</ul>;
}
