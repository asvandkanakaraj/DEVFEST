"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/ui/Cta";
import { events, feeOf } from "@/content/events";
import { studentOf } from "@/lib/college";
import { answer, eventOf, nameOf, readNotes, useStore, type Note, type Person } from "@/lib/store";
import { Avatar } from "./Avatar";
import { Room } from "./Room";

const when = (at: number) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at);
const TITLE: Record<Exclude<Note["kind"], "invite">, string> = { accepted: "accepted your invitation", declined: "declined your invitation", left: "left your team", cancelled: "cancelled the ticket" };

function Item({ n, people }: { n: Note; people: Person[] }) {
  const [bad, setBad] = useState("");
  const e = events[eventOf(n.event)], from = nameOf(people, n.from), s = studentOf(n.from);
  const say = async (yes: boolean) => setBad((await answer(n.id, yes)) ?? "");
  return (
    <li className="note" data-kind={n.kind} data-open={n.kind === "invite" && !n.answer}>
      <Avatar mail={n.from} />
      <div>
        <h2 className="heading">{n.kind === "invite" ? `${from} invited you to join ${n.team}` : `${from} ${TITLE[n.kind]}`}</h2>
        <p className="note__from">{n.from}{s && `, ${s.year}, ${s.code}`}</p>
        <dl>
          <div><dt>Event</dt><dd>{e.name}</dd></div>
          <div><dt>When</dt><dd>{e.when}</dd></div>
          <div><dt>Where</dt><dd>{e.where}</dd></div>
          {n.kind === "invite" ? <div><dt>Entry</dt><dd>{feeOf(e)}</dd></div> : <div><dt>Team</dt><dd>{n.team}</dd></div>}
        </dl>
        {n.kind === "invite" && (n.answer
          ? <p className="note__said">{{ accepted: "You joined this team.", declined: "You declined.", closed: "This invitation was withdrawn." }[n.answer]}</p>
          : <div className="room__act"><button className="btn" onClick={() => say(true)}>Accept<Arrow /></button><button className="quiet" onClick={() => say(false)}>Decline</button></div>)}
        {(n.answer === "accepted" || n.kind === "accepted") && <Link className="quiet" href="/tickets">See the ticket</Link>}
        {bad && <p className="line__bad" role="alert">{bad}</p>}
      </div>
      <time dateTime={new Date(n.at).toISOString()}>{when(n.at)}</time>
    </li>
  );
}

export function Inbox() {
  const { me, notes, people } = useStore();
  const mail = me?.mail;
  useEffect(() => {
    if (mail) void readNotes();
  }, [mail, notes.length]);
  return (
    <Room title="Inbox" path="/inbox" ask="Sign in to see your invitations.">
      {me && (notes.length
        ? <ul className="notes">{notes.map((n) => <Item key={n.id} n={n} people={people} />)}</ul>
        : <p className="heading room__ask">Nothing here yet. When a team leader invites you, it shows up here.</p>)}
    </Room>
  );
}
