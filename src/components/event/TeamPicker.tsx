"use client";

import { useEffect, useId, useState } from "react";
import { Avatar } from "@/components/account/Avatar";
import { site } from "@/content/devfest";
import { DOMAIN, isStudentMail } from "@/lib/college";
import { search, type Found, type User } from "@/lib/store";

/** Copies or shares a message for a friend who has no account on the main website yet. */
function InviteLink({ mail, event }: { mail: string; event: string }) {
  const [done, setDone] = useState("");
  const words = () => `Join my team for ${event} at DevFest 2027. Sign in on the DEVS REC website with your college mail, then I can add you.${site.main && ` ${site.main}`}`;
  return (
    <div className="find__new">
      <p><b>{mail}</b> has not signed in yet. Send them this invite, then add them once they are in.</p>
      <div>
        <button type="button" className="chip" onClick={() => navigator.clipboard.writeText(words()).then(() => setDone("Copied"), () => setDone("Could not copy"))}>Copy invite</button>
        <button type="button" className="chip" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(words())}`, "_blank", "noopener,noreferrer")}>Send on WhatsApp</button>
        <span role="status">{done}</span>
      </div>
    </div>
  );
}

/** Finds teammates by mail among the students the backend knows. `room`: how many more fit. */
export function TeamPicker({ event, id: eventId, me, picked, taken, room, onPick }: { event: string; id: number; me: User; picked: Found[]; taken: number[]; room: number; onPick: (people: Found[]) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [got, setGot] = useState<{ q: string; list: Found[]; bad: string }>({ q: "", list: [], bad: "" });
  const id = useId();
  const s = q.trim().toLowerCase();
  useEffect(() => {
    if (s.length < 2) return;
    let gone = false;
    const wait = setTimeout(() => {
      search(eventId, s).then(
        (list) => !gone && setGot({ q: s, list, bad: "" }),
        (e: Error) => !gone && setGot({ q: s, list: [], bad: e.message }),
      );
    }, 250);
    return () => {
      gone = true;
      clearTimeout(wait);
    };
  }, [eventId, s]);
  const answered = s.length >= 2 && got.q === s;
  const found = answered ? got.list.filter((p) => p.id !== me.id && !taken.includes(p.id) && !picked.some((x) => x.id === p.id)) : [];
  const stranger = answered && !got.bad && !got.list.length && isStudentMail(s) ? s : "";
  const says = !answered || found.length || stranger ? "" : got.bad ? got.bad : s === me.email.toLowerCase() ? "That is you. You are already in." : got.list.length ? "Already on your team." : s.includes("@") && /\.\w{2,}$/.test(s) && !s.endsWith(DOMAIN) ? "Only Rajalakshmi student mails can join." : "Nobody matches. Type the full mail to invite them.";
  const show = open && room > 0 && found.length > 0;
  const pick = (i: number) => {
    const p = found[i];
    if (!p) return;
    onPick([...picked, p]);
    setQ("");
    setAt(0);
    setOpen(false);
  };
  return (
    <div className="find">
      {picked.length > 0 && (
        <ul className="people people--set">
          {picked.map((m) => <li key={m.id}><Avatar mail={m.email} /><span>{m.email}</span><button type="button" className="chip" aria-label={`Remove ${m.email}`} onClick={() => onPick(picked.filter((x) => x.id !== m.id))}>Remove</button></li>)}
        </ul>
      )}
      {room > 0 ? (
        <div className="line find__box" onBlur={(e) => e.currentTarget.contains(e.relatedTarget) || setOpen(false)}>
          <label htmlFor={`${id}-q`}>Search by mail, {room} {room === 1 ? "spot" : "spots"} open</label>
          <input
            id={`${id}-q`} value={q} role="combobox" aria-expanded={show} aria-controls={`${id}-l`} aria-autocomplete="list" aria-activedescendant={show ? `${id}-${at}` : undefined}
            autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="email" placeholder="name.k.2025.aids"
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
              // cleared with someone chosen: the list steps out of the way of the button
              setOpen(!!e.target.value || !picked.length);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setOpen(true);
                if (found.length) setAt((at + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (show) pick(at);
              } else if (e.key === "Escape") setOpen(false);
            }}
          />
          {show && (
            <ul id={`${id}-l`} className="people find__list" role="listbox" aria-label="People">
              {found.map((p, i) => (
                <li key={p.id} id={`${id}-${i}`} role="option" aria-selected={i === at} data-at={i === at} onPointerMove={() => setAt(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(i)}>
                  <Avatar mail={p.email} />
                  <span><b>{p.email}</b>{p.name}, year {p.year}, {p.department}</span>
                </li>
              ))}
            </ul>
          )}
          {says && <p className="line__bad" role="status">{says}</p>}
          {stranger && <InviteLink key={stranger} mail={stranger} event={event} />}
        </div>
      ) : <p className="find__full">Your team is full.</p>}
    </div>
  );
}
