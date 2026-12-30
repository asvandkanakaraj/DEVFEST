import { EventArt } from "@/components/art/EventArt";
import { events } from "@/content/events";

/** Three tickets that keep changing places, nobody's yet. */
export function Deck() {
  return (
    <div className="deck" aria-hidden>
      {[0, 6, 8].map((e, i) => (
        <div key={e} className="deck__t" data-pink={i === 1} style={{ "--k": i } as React.CSSProperties}>
          <div className="deck__a"><EventArt index={e} weight={6} color={i === 1 ? "#060507" : "#ffffff"} /><b>{events[e].name}</b></div>
          <div className="deck__b"><span>Unknown</span><i /></div>
        </div>
      ))}
    </div>
  );
}
