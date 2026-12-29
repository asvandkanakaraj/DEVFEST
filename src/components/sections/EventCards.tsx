"use client";

import { useState } from "react";
import { EventArt } from "@/components/art/EventArt";
import { Arrow } from "@/components/ui/Cta";
import { openEvent } from "@/components/ui/EventDialog";
import { FitWords } from "@/components/ui/FitWords";
import PixelTransition from "@/components/ui/PixelTransition";
import { events, type FestEvent } from "@/content/devfest";

type Hooks = { onFocus?: () => void; onHover?: (i: number) => void };

function Card({ e, i, onFocus, onHover }: { e: FestEvent; i: number } & Hooks) {
  const [on, setOn] = useState(false);
  const light = (v: boolean) => {
    setOn(v);
    onHover?.(v ? i : -1);
  };
  return (
    <li className="ecard" data-on={on} style={{ "--i": i } as React.CSSProperties}>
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
      <button
        type="button" className="ecard__hit" aria-haspopup="dialog" aria-label={`${e.name}. ${e.kind}: ${e.tagline}. Open details`}
        onPointerEnter={(ev) => ev.pointerType === "mouse" && light(true)}
        onPointerLeave={() => light(false)}
        onFocus={(ev) => {
          if (!ev.currentTarget.matches(":focus-visible")) return;
          light(true);
          onFocus?.();
        }}
        onBlur={() => light(false)}
        onClick={() => openEvent(i)}
      />
    </li>
  );
}

/** Twelve cards on one view. The panes themselves are drawn by the glass scene behind; these are the
 * words on them. `onFocus`: a card was reached with the keyboard. */
export function EventCards({ style, ...hooks }: { style?: React.CSSProperties } & Hooks) {
  return <ul className="ecards__grid" style={style}>{events.map((e, i) => <Card key={e.name} e={e} i={i} {...hooks} />)}</ul>;
}
