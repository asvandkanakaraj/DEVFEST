"use client";

import { useId, useState } from "react";
import { Avatar } from "@/components/account/Avatar";
import { site } from "@/content/devfest";
import { studentOf } from "@/lib/college";
import { ticketFor, useStore } from "@/lib/store";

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

/** Finds teammates by mail among the people who have signed in. `room`: how many more fit. */
export function TeamPicker({ event, slug, picked, taken, room, onPick }: { event: string; slug: string; picked: string[]; taken: string[]; room: number; onPick: (mails: string[]) => void }) {
  const { me, people, all } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const id = useId();
  const s = q.trim().toLowerCase();
  const found = people
    .filter((p) => p.mail !== me?.mail && !picked.includes(p.mail) && !taken.includes(p.mail) && p.mail.includes(s))
    .sort((a, b) => +b.mail.startsWith(s) - +a.mail.startsWith(s) || a.mail.localeCompare(b.mail))
    .slice(0, 5)
    .map((p) => ({ ...p, busy: !!ticketFor(all, slug, p.mail) }));
  const typed = studentOf(s), stranger = typed && !people.some((p) => p.mail === typed.mail);
  const says = !s || found.length || stranger ? "" : s === me?.mail ? "That is you. You are already in." : picked.includes(s) || taken.includes(s) ? "Already on your team." : s.includes("@") && /\.\w{2,}$/.test(s) ? "Only Rajalakshmi student mails can join." : "Nobody signed in matches. Type the full mail to invite them.";
  const show = open && room > 0 && found.length > 0;
  const pick = (i: number) => {
    const p = found[i];
    if (!p || p.busy) return;
    onPick([...picked, p.mail]);
    setQ("");
    setAt(0);
    setOpen(false);
  };
  return (
    <div className="find">
      {picked.length > 0 && (
        <ul className="people people--set">
          {picked.map((m) => <li key={m}><Avatar mail={m} /><span>{m}</span><button type="button" className="chip" aria-label={`Remove ${m}`} onClick={() => onPick(picked.filter((x) => x !== m))}>Remove</button></li>)}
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
              {found.map((p, i) => {
                const f = studentOf(p.mail);
                return (
                  <li key={p.mail} id={`${id}-${i}`} role="option" aria-selected={i === at} aria-disabled={p.busy} data-at={i === at} onPointerMove={() => setAt(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(i)}>
                    <Avatar mail={p.mail} />
                    <span><b>{p.mail}</b>{p.busy ? "Already in a team for this event" : f && `${f.year}, ${f.code}`}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {says && <p className="line__bad" role="status">{says}</p>}
          {stranger && <InviteLink key={typed.mail} mail={typed.mail} event={event} />}
        </div>
      ) : <p className="find__full">Your team is full.</p>}
    </div>
  );
}
