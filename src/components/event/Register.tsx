"use client";

import { useState } from "react";
import { Avatar } from "@/components/account/Avatar";
import { PlanButton } from "@/components/plan/PlanButton";
import { Btn } from "@/components/ui/Btn";
import { events } from "@/content/events";
import { ApiError, signInHref } from "@/lib/api";
import { disband, invite, register, retry, useEntry, useShown, withdraw, type Entry, type Found, type Member, type User } from "@/lib/store";
import { Clash, useBooked } from "./Clash";
import { TeamPicker } from "./TeamPicker";
import { Ticket, type Mate } from "./Ticket";

type Open = Extract<Entry, { state: "open" }>;
/** Still counts towards the team: asked and not answered, or joined. */
const holding = (m: Member) => m.status === "PENDING" || m.status === "ACCEPTED";
const mateOf = (m: Member): Mate => ({ name: m.name, state: m.status === "ACCEPTED" ? "joined" : "sent" });

/** One event for one signed-in student: register alone, or gather a team first. */
function Form({ index, open, user, reload }: { index: number; open: Open; user: User; reload: () => Promise<void> }) {
  const e = useShown(index), { remote, team } = open, { min_team_size: min, max_team_size: max } = remote;
  const [picked, setPicked] = useState<Found[]>([]);
  const [bad, setBad] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const mates = (team?.members ?? []).filter((m) => m.user_id !== team!.lead.id && holding(m));
  const joined = mates.filter((m) => m.status === "ACCEPTED");
  const room = max - 1 - mates.length - picked.length;

  const run = async (what: () => Promise<unknown>, full?: string) => {
    setBusy(true);
    setBad("");
    try {
      await what();
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      if (err.status === 401) return location.assign(signInHref(e.slug));
      setBad(err.status === 409 && full ? full : err.message);
    } finally {
      await reload();
      setBusy(false);
    }
  };
  const send = () => run(async () => {
    for (const p of picked) {
      await invite(remote.id, p.id);
      setPicked((list) => list.filter((x) => x.id !== p.id));
    }
  });
  const enter = (members?: number[]) => run(() => register(remote.id, members), "This event is full.");

  if (team && !team.is_lead) return <p className="reg__ask">You are on {team.lead.name}’s team. The leader registers the team.</p>;

  const short = min - 1 - joined.length, waiting = mates.length - joined.length;
  return (
    <>
      <div className="reg__who">
        <Avatar mail={user.email} />
        <p><b>{user.name}</b><span>{user.roll_no}</span><span>{user.year && `Year ${user.year}`}{user.department && `, ${user.department}`}</span></p>
        <a className="quiet" href="/profile/">Edit</a>
      </div>
      {mates.length > 0 && (
        <ul className="people people--set">
          {mates.map((m) => (
            <li key={m.user_id} data-in={m.status === "ACCEPTED"}>
              <Avatar mail={m.email} />
              <span><b>{m.name}</b>{m.email}</span>
              <em>{m.status === "ACCEPTED" ? "Joined" : "Request sent"}</em>
              {m.status === "PENDING" && m.invitation_id && <button type="button" className="chip" disabled={busy} aria-label={`Withdraw the request to ${m.email}`} onClick={() => run(() => withdraw(m.invitation_id!))}>Withdraw</button>}
            </li>
          ))}
        </ul>
      )}
      {max > 1 && (room > 0 || picked.length > 0) && <TeamPicker event={e.name} id={remote.id} me={user} picked={picked} taken={mates.map((m) => m.user_id)} room={room} onPick={setPicked} />}
      <div className="room__act">
        {picked.length > 0
          ? <Btn disabled={busy} onClick={send}>{picked.length > 1 ? `Send ${picked.length} requests` : "Send request"}</Btn>
          : !mates.length && min === 1
            ? <Btn disabled={busy} onClick={() => enter()}>{max > 1 ? "Register just me" : "Register"}</Btn>
            : <Btn disabled={busy || !team?.can_register} onClick={() => enter(joined.map((m) => m.user_id))}>Register team</Btn>}
        {!picked.length && max > 1 && (waiting > 0 ? <span>Waiting for {waiting} to accept.</span> : short > 0 && <span>Invite {short} more {short === 1 ? "teammate" : "teammates"} first.</span>)}
      </div>
      {team && <button type="button" className="quiet" disabled={busy} onBlur={() => setSure(false)} onClick={() => (sure ? run(() => disband(remote.id)) : setSure(true))}>{sure ? "Tap again to confirm" : "Cancel team"}</button>}
      {bad && <p className="line__bad" role="alert">{bad}</p>}
    </>
  );
}

export function Register({ index }: { index: number }) {
  const { entry, user, reload } = useEntry(index);
  const e = useShown(index);
  const open = entry.state === "open" ? entry : null;
  const done = open?.registration.registered ? open.registration : null;
  const team = open?.team;
  const booked = useBooked(index);
  const [agreed, setAgreed] = useState(false);
  const ask = !!open && !done && booked.length > 0 && !agreed;
  return (
    <section id="register" className="ev__sec reg ink" aria-labelledby="register-title">
      <div className="grid12">
        <h2 id="register-title" className="display">{done ? "You are in" : "Register"}</h2>
        <div className="reg__form" aria-live="polite">
          {entry.state === "loading" && <p className="reg__ask">One moment.</p>}
          {entry.state === "closed" && <p className="reg__ask">Registration opens soon.</p>}
          {entry.state === "signin" && (
            <>
              <p className="reg__ask">Sign in to get your ticket.</p>
              <div><Btn href={signInHref(events[index].slug)}>Register</Btn></div>
            </>
          )}
          {entry.state === "down" && (
            <>
              <p className="reg__ask">Registration could not be reached.</p>
              <div><Btn onClick={retry}>Try again</Btn></div>
            </>
          )}
          {done && (
            <>
              <p className="reg__ask">{done.status === "PENDING" ? "Registered. Payment is pending." : "Your ticket is ready."}</p>
              <div><Btn href="/profile/tickets/">My tickets</Btn></div>
            </>
          )}
          {open && !done && !ask && user && <Form key={open.remote.id} index={index} open={open} user={user} reload={reload} />}
          {!done && <Clash index={index} onAgree={ask ? () => setAgreed(true) : undefined} />}
          <PlanButton index={index} />
        </div>
        <Ticket
          index={index} event={e} lead={team?.lead.name ?? user?.name} size={team ? team.members.filter((m) => m.user_id !== team.lead.id && holding(m)).length + 1 : 1}
          mates={team?.members.filter((m) => m.user_id !== team.lead.id && holding(m)).map(mateOf)}
          status={!done ? "Draft" : done.status === "PENDING" ? "Unpaid" : e.fee === 0 ? "Free" : "Paid"}
        />
      </div>
    </section>
  );
}
