"use client";

import { EventArt } from "@/components/art/EventArt";
import { site } from "@/content/devfest";
import { events, feeOf } from "@/content/events";
import { nameOf, useStore, type Ticket as T } from "@/lib/store";
import { noise1 } from "@/lib/voronoi";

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

/** A ticket: pink once it is paid, dark until then. Teammates who have not accepted yet are faint. */
export function Ticket({ index, ticket: t, draft }: { index: number; ticket?: T; draft?: { team: string; size: number; mails: string[] } }) {
  const { me, people } = useStore();
  const e = events[index], [date, time] = e.when.split(", ");
  const status = !t ? "Draft" : !e.fee ? "Free" : t.paid ? "Paid" : "Unpaid";
  const lead = t?.lead ?? me?.mail, size = t?.size ?? draft?.size ?? 1, team = (t?.team ?? draft?.team ?? "").trim();
  const mates = t?.mates ?? (draft?.mails ?? []).map((mail) => ({ mail, state: "draft" as const }));
  const open = t?.paid ? 0 : Math.max(0, size - 1 - mates.length);
  return (
    <article className="pass" data-status={t?.paid || (t && !e.fee) ? "paid" : "unpaid"} aria-label={`${e.name} ticket, ${status.toLowerCase()}`}>
      <div className="pass__main">
        <div className="pass__top"><span>{site.title}</span><span>{e.kind}</span></div>
        <EventArt index={index} weight={6} color={t?.paid || (t && !e.fee) ? "#060507" : "#ffffff"} className="pass__art" />
        <p className="pass__event">{e.name}</p>
        <dl>
          <div><dt>Date</dt><dd>{date}</dd></div>
          <div><dt>Time</dt><dd>{time}</dd></div>
          <div><dt>Place</dt><dd>{e.where}</dd></div>
          <div><dt>Entry</dt><dd>{feeOf(e)}</dd></div>
        </dl>
      </div>
      <div className="pass__stub">
        <p className="pass__name" data-empty={!lead}>{lead ? nameOf(people, lead) : "Your name"}</p>
        {size > 1 && (
          <>
            <p className="pass__more">{team || "Your team"}</p>
            <ul className="pass__team">
              {mates.map((m) => <li key={m.mail} data-in={m.state === "joined"}><span>{nameOf(people, m.mail)}</span><span>{{ joined: "In", sent: "Invited", draft: "Not sent" }[m.state]}</span></li>)}
              {Array.from({ length: open }, (_, i) => <li key={i} data-in={false}><span>Open spot</span></li>)}
            </ul>
          </>
        )}
        <div className="pass__foot">
          <Bars text={t?.id ?? `${e.slug}${lead ?? ""}`} />
          <span>{status}</span>
        </div>
      </div>
    </article>
  );
}
