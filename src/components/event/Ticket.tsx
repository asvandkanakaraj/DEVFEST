"use client";

import { EventArt } from "@/components/art/EventArt";
import { site } from "@/content/devfest";
import { feeOf, type FestEvent } from "@/content/events";
import { noise1 } from "@/lib/voronoi";

export type Mate = { name: string; state: "joined" | "sent" };
type Props = { index: number; event: FestEvent; lead?: string; size: number; mates?: Mate[]; status: "Draft" | "Free" | "Paid" | "Unpaid" };

/** Bars that belong to one ticket. */
function Bars({ text }: { text: string }) {
  let seed = 7;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const bars: { x: number; w: number }[] = [];
  for (let x = 0, i = 0; x < 196; i++) {
    const w = 1 + Math.floor(noise1(i, seed) * 4);
    bars.push({ x, w });
    x += w + 1 + Math.floor(noise1(i, seed + 1) * 3);
  }
  return <svg className="pass__bars" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden>{bars.map((b) => <rect key={b.x} x={b.x} width={b.w} height="40" />)}</svg>;
}

/** A ticket: pink once it is confirmed, dark until then. Teammates who have not accepted yet are faint. */
export function Ticket({ index, event: e, lead, size, mates = [], status }: Props) {
  const [date, time] = e.when.split(", ");
  const sure = status === "Paid" || status === "Free";
  const open = Math.max(0, size - 1 - mates.length);
  return (
    <article className="pass" data-status={sure ? "paid" : "unpaid"} aria-label={`${e.name} ticket, ${status.toLowerCase()}`}>
      <div className="pass__main">
        <div className="pass__top"><span>{site.title}</span><span>{e.kind}</span></div>
        <EventArt index={index} weight={6} color={sure ? "#060507" : "#ffffff"} className="pass__art" />
        <p className="pass__event">{e.name}</p>
        <dl>
          <div><dt>Date</dt><dd>{date}</dd></div>
          <div><dt>Time</dt><dd>{time}</dd></div>
          <div><dt>Place</dt><dd>{e.where}</dd></div>
          <div><dt>Entry</dt><dd>{feeOf(e)}</dd></div>
        </dl>
      </div>
      <div className="pass__stub">
        <p className="pass__name" data-empty={!lead}>{lead ?? "Unknown"}</p>
        {size > 1 && (
          <>
            <p className="pass__more">Your team</p>
            <ul className="pass__team">
              {mates.map((m, i) => <li key={i} data-in={m.state === "joined"}><span>{m.name}</span><span>{m.state === "joined" ? "In" : "Invited"}</span></li>)}
              {Array.from({ length: open }, (_, i) => <li key={`open${i}`} data-in={false}><span>Open spot</span></li>)}
            </ul>
          </>
        )}
        <div className="pass__foot">
          <Bars text={`${e.slug}${lead ?? ""}`} />
          <span>{status}</span>
        </div>
      </div>
    </article>
  );
}
