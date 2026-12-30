"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { EventArt } from "@/components/art/EventArt";
import { Arrow } from "@/components/ui/Cta";
import { FitWords } from "@/components/ui/FitWords";
import PixelTransition from "@/components/ui/PixelTransition";
import { events, hrefOf, type FestEvent } from "@/content/events";
import { openEvent } from "@/lib/trip";

type Hooks = { onFocus?: () => void; onHover?: (i: number) => void };

function Card({ e, i, onFocus, onHover }: { e: FestEvent; i: number } & Hooks) {
  const li = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  const light = (v: boolean) => {
    setOn(v);
    onHover?.(v ? i : -1);
  };
  return (
    <li ref={li} className="ecard" data-on={on} style={{ "--i": i } as React.CSSProperties}>
      <div className="ecard__in" inert>
        <PixelTransition
          className="ecard__flip" aspectRatio="auto" active={on} gridSize={12} pixelColor="var(--white)" pattern="ripple" randomness={0.4} animationStepDuration={0.2}
          firstContent={
            <div className="ecard__front">
              <EventArt index={i} weight={5} />
              <span className="ecard__name">{e.name}</span>
              {e.kind === "Workshop" && <span className="tag">Workshop</span>}
              <span className="ecard__go"><Arrow /></span>
            </div>
          }
          secondContent={
            <div className="ecard__back">
              <FitWords text={e.tagline} className="ecard__fit" />
              <span className="ecard__foot">View event <Arrow /></span>
            </div>
          }
        />
      </div>
      <Link
        href={hrefOf(i)} className="ecard__hit" aria-label={`${e.name}. ${e.kind}: ${e.tagline}. View event`}
        onPointerEnter={(ev) => ev.pointerType === "mouse" && light(true)}
        onPointerLeave={() => light(false)}
        onFocus={(ev) => {
          if (!ev.currentTarget.matches(":focus-visible")) return;
          light(true);
          onFocus?.();
        }}
        onBlur={() => light(false)}
        onNavigate={(ev) => {
          ev.preventDefault();
          openEvent(i, li.current!);
        }}
      />
    </li>
  );
}

/** Twelve cards on one view. The panes themselves are drawn by the glass scene behind; these are the
 * words on them. `onFocus`: a card was reached with the keyboard. */
export function EventCards({ style, ...hooks }: { style?: React.CSSProperties } & Hooks) {
  return <ul id="events-cards" className="ecards__grid" style={style}>{events.map((e, i) => <Card key={e.name} e={e} i={i} {...hooks} />)}</ul>;
}
