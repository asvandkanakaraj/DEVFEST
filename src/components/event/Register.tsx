"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/account/Avatar";
import { Btn } from "@/components/ui/Btn";
import { events } from "@/content/events";
import { prefixOf, studentOf } from "@/lib/college";
import { createTicket, invite, nameOf, preview, registrationOpen, ticketFor, useStore, withdraw, type Ticket as T } from "@/lib/store";
import { TeamPicker } from "./TeamPicker";
import { Ticket } from "./Ticket";

/** The leader's team after the ticket is made: who was asked, who is in, and room for more. */
function Team({ t, name }: { t: T; name: string }) {
  const { people } = useStore();
  const [picked, setPicked] = useState<string[]>([]);
  const [bad, setBad] = useState("");
  const room = t.size - 1 - t.mates.length - picked.length;
  const run = async (what: Promise<string | void>) => {
    const no = await what;
    setBad(no ?? "");
    return !no;
  };
  return (
    <>
      <ul className="people people--set">
        {t.mates.map((m) => (
          <li key={m.mail} data-in={m.state === "joined"}>
            <Avatar mail={m.mail} />
            <span><b>{nameOf(people, m.mail)}</b>{m.mail}</span>
            <em>{m.state === "joined" ? "Joined" : "Request sent"}</em>
            {m.state === "sent" && <button type="button" className="chip" aria-label={`Withdraw the request to ${m.mail}`} onClick={() => run(withdraw(t.id, m.mail))}>Withdraw</button>}
          </li>
        ))}
      </ul>
      {(room > 0 || picked.length > 0) && <TeamPicker event={name} slug={t.event} picked={picked} taken={t.mates.map((m) => m.mail)} room={room} onPick={setPicked} />}
      {picked.length > 0 && <div><Btn onClick={async () => void ((await run(invite(t.id, picked))) && setPicked([]))}>{picked.length > 1 ? `Send ${picked.length} requests` : "Send request"}</Btn></div>}
      {bad && <p className="line__bad" role="alert">{bad}</p>}
    </>
  );
}

export function Register({ index }: { index: number }) {
  if (registrationOpen) return <Form index={index} />;
  return (
    <section id="register" className="ev__sec reg ink" aria-labelledby="register-title">
      <div className="grid12">
        <h2 id="register-title" className="display">Register</h2>
        <div className="reg__form"><p className="reg__ask">Registration opens soon.</p></div>
      </div>
    </section>
  );
}

function Form({ index }: { index: number }) {
  const e = events[index], { min, max } = e.team;
  const { me, tickets, notes, people } = useStore();
  const [size, setSize] = useState(min);
  const [team, setTeam] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [bad, setBad] = useState<{ team?: string; all?: string }>({});
  const s = me && studentOf(me.mail);
  const mine = me ? ticketFor(tickets, e.slug, me.mail) : undefined;
  const asked = notes.find((n) => n.kind === "invite" && !n.answer && n.event === e.slug);

  const send = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (size > 1 && !team.trim()) {
      setBad({ team: "Give your team a name." });
      return document.getElementById("reg-team")?.focus();
    }
    const no = await createTicket(e.slug, size > 1 ? team.trim() : "", size, size > 1 ? picked : []);
    setBad({ all: no ?? "" });
  };

  return (
    <section id="register" className="ev__sec reg ink" aria-labelledby="register-title">
      <div className="grid12">
        <h2 id="register-title" className="display">{mine ? "You are in" : "Register"}</h2>
        <div className="reg__form">
          {me && mine && (
            <>
              <p className="reg__ask">{mine.lead !== me.mail ? `You joined ${mine.team}.` : mine.size > 1 ? `Your team, ${mine.team}` : "Your ticket is ready."}</p>
              {mine.lead === me.mail && mine.size > 1 && !mine.paid && <Team t={mine} name={e.name} />}
              <div><Btn href="/tickets" tone={mine.lead === me.mail && !mine.paid ? "line" : "pink"}>My tickets</Btn></div>
            </>
          )}
          {me && s && !mine && (
            <form onSubmit={send} noValidate>
              {asked && <p className="reg__asked"><b>{nameOf(people, asked.from)}</b> invited you to join {asked.team}. <Link className="quiet" href="/inbox">Open inbox</Link></p>}
              <div className="reg__who">
                <Avatar mail={me.mail} />
                <p><b>{me.name}</b><span>{prefixOf(s)}{me.roll}</span><span>{s.year}, {s.department}</span></p>
                <Link className="quiet" href="/profile">Edit</Link>
              </div>
              {max > 1 && (
                <>
                  <fieldset className="pick">
                    <legend>How many teammates, without you?</legend>
                    <div>{Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
                      <label key={n}><input type="radio" name="size" value={n} checked={size === n} onChange={() => {
                        setSize(n);
                        setPicked((p) => p.slice(0, n - 1));
                      }} /><span>{n === 1 ? "Just me" : n - 1}</span></label>
                    ))}</div>
                  </fieldset>
                  {size > 1 && (
                    <>
                      <div className="line">
                        <label htmlFor="reg-team">Team name</label>
                        <input id="reg-team" value={team} maxLength={40} autoComplete="off" aria-invalid={!!bad.team} aria-describedby={bad.team ? "reg-team-bad" : undefined} onChange={(ev) => {
                          setTeam(ev.target.value);
                          setBad({});
                        }} />
                        {bad.team && <p id="reg-team-bad" className="line__bad">{bad.team}</p>}
                      </div>
                      <TeamPicker event={e.name} slug={e.slug} picked={picked} taken={[]} room={size - 1 - picked.length} onPick={setPicked} />
                    </>
                  )}
                </>
              )}
              <div className="room__act">
                <Btn>{size === 1 ? (e.fee ? `Pay ₹${e.fee}` : "Get ticket") : picked.length > 1 ? `Send ${picked.length} requests` : picked.length ? "Send request" : "Get ticket"}</Btn>
                {size === 1 && e.fee > 0 && <span>Your ticket is ready as soon as you pay.{preview && " Preview: no money is taken."}</span>}
                {size > 1 && !picked.length && <span>You can invite teammates later.</span>}
              </div>
              {bad.all && <p className="line__bad" role="alert">{bad.all}</p>}
            </form>
          )}
          {me && preview && <p className="room__note">Preview. Tickets and requests are samples kept in this browser.</p>}
        </div>
        <Ticket index={index} ticket={mine} draft={{ team, size, mails: picked }} />
      </div>
    </section>
  );
}
