"use client";

import { useState } from "react";
import { EventArt } from "@/components/art/EventArt";
import BorderGlow from "@/components/ui/BorderGlow";
import { openEvent } from "@/components/ui/EventDialog";
import { FitWords } from "@/components/ui/FitWords";
import PixelTransition from "@/components/ui/PixelTransition";
import { Voices } from "@/components/ui/Voices";
import { events, type FestEvent } from "@/content/devfest";

function Card({ e, i, onFocus }: { e: FestEvent; i: number; onFocus?: () => void }) {
  const [on, setOn] = useState(false);
  return (
    <li className="ecard" data-on={on} style={{ "--i": i } as React.CSSProperties}>
      <BorderGlow className="ecard__glow" borderRadius={0} backgroundColor="#0f0d11" glowColor="331 97 58" colors={["#fc2d92", "#ffffff", "#fc2d92"]} glowRadius={22} glowIntensity={0.7} fillOpacity={0.12} edgeSensitivity={20} coneSpread={18}>
        <div className="ecard__in" inert>
          <PixelTransition
            className="ecard__flip" aspectRatio="auto" active={on} gridSize={12} pixelColor="var(--pink)" pattern="ripple" randomness={0.4} animationStepDuration={0.24}
            firstContent={
              <div className="ecard__front">
                <EventArt index={i} weight={5} />
                <Voices text={e.name} className="ecard__name" />
                {e.kind === "Workshop" && <span className="tag">Workshop</span>}
              </div>
            }
            secondContent={
              <div className="ecard__back">
                <FitWords text={e.tagline} className="ecard__fit" />
                <span className="ecard__foot"><span>{e.kind}</span><b className="display">{String(i + 1).padStart(2, "0")}</b></span>
              </div>
            }
          />
        </div>
      </BorderGlow>
      <button
        type="button" className="ecard__hit" aria-haspopup="dialog" aria-label={`${e.name}. ${e.kind}: ${e.tagline}. Open details`}
        onPointerEnter={(ev) => ev.pointerType === "mouse" && setOn(true)}
        onPointerLeave={() => setOn(false)}
        onFocus={(ev) => {
          if (!ev.currentTarget.matches(":focus-visible")) return;
          setOn(true);
          onFocus?.();
        }}
        onBlur={() => setOn(false)}
        onClick={() => openEvent(i)}
      />
    </li>
  );
}

/** Twelve cards on one view. `onFocus`: a card was reached with the keyboard. */
export function EventCards({ style, onFocus }: { style?: React.CSSProperties; onFocus?: () => void }) {
  return <ul className="ecards__grid" style={style}>{events.map((e, i) => <Card key={e.name} e={e} i={i} onFocus={onFocus} />)}</ul>;
}
