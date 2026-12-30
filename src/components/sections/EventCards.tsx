"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { EventArt } from "@/components/art/EventArt";
import { Arrow } from "@/components/ui/Btn";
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
    <li ref={li} className="ecard" style={{ "--i": i } as React.CSSProperties}>
      <div className="ecard__in" inert>
        <PixelTransition
          className="ecard__flip" aspectRatio="auto" active={on} gridSize={12} pixelColor="var(--white)" pattern="ripple" randomness={0.4} animationStepDuration={0.2}
          firstContent={
            <div className="ecard__face">
              <EventArt index={i} weight={5} className="ecard__art" />
              <span className="ecard__foot">
                <span><span className="ecard__name">{e.name}</span><span className="ecard__line">{e.kind === "Workshop" ? <em>Workshop</em> : e.tagline}</span></span>
                <Arrow />
              </span>
            </div>
          }
          secondContent={
            <div className="ecard__face ecard__face--white">
              <FitWords text={e.tagline} className="ecard__fit" />
              <span className="ecard__view">View event <Arrow /></span>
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

/** Twelve plain black cards on one view. White pixels burst over the one under the cursor. `onFocus`: a card was reached with the keyboard. */
export function EventCards({ style, ...hooks }: { style?: React.CSSProperties } & Hooks) {
  return <ul id="events-cards" className="ecards__grid" style={style}>{events.map((e, i) => <Card key={e.name} e={e} i={i} {...hooks} />)}</ul>;
}
