"use client";

import Link from "next/link";
import { useState } from "react";
import { Ticket } from "@/components/event/Ticket";
import { Arrow } from "@/components/ui/Cta";
import { events, feeOf, hrefOf } from "@/content/events";
import { eventOf, holdUp, leave, pay, preview, useStore, type Ticket as T } from "@/lib/store";
import { Room } from "./Room";

function Item({ t, mail }: { t: T; mail: string }) {
  const [sure, setSure] = useState(false);
  const [said, setSaid] = useState("");
  const i = eventOf(t.event), e = events[i], lead = t.lead === mail, wait = holdUp(t), free = !e.fee;
  const run = async (what: Promise<string | void>) => setSaid((await what) ?? "");
  return (
    <li>
      <Ticket index={i} ticket={t} />
      {!t.paid && (
        <div className="mine__act">
          {!free && (lead
            ? <button className="btn" disabled={!!wait} onClick={() => run(pay(t.id))}>Pay {feeOf(e)}<Arrow /></button>
            : <p>Your team leader pays for this ticket.</p>)}
          {lead && wait && <p>{wait}</p>}
          <div className="mine__more">
            {lead && t.size > 1 && <Link className="quiet" href={`${hrefOf(i)}#register`}>Edit team</Link>}
            <button className="quiet" onBlur={() => setSure(false)} onClick={() => (sure ? run(leave(t.id)) : setSure(true))}>{sure ? "Tap again to confirm" : lead ? "Cancel ticket" : "Leave team"}</button>
          </div>
        </div>
      )}
      {t.paid && preview && <p className="mine__act">Preview. No money was taken.</p>}
      {said && <p className="line__bad" role="alert">{said}</p>}
    </li>
  );
}

export function Tickets() {
  const { me, tickets } = useStore();
  return (
    <Room title="My tickets" path="/tickets" ask="Sign in to see your tickets.">
      {me && (tickets.length
        ? <ul className="mine">{tickets.map((t) => <Item key={t.id} t={t} mail={me.mail} />)}</ul>
        : (
          <div className="room__ask">
            <p className="heading">No tickets yet. Register for an event and its ticket appears here.</p>
            <Link className="btn" href="/#events">Browse events<Arrow /></Link>
          </div>
        ))}
    </Room>
  );
}
