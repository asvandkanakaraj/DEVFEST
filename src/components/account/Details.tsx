"use client";

import { useRef, useState } from "react";
import { Arrow } from "@/components/ui/Cta";
import { COLLEGE, prefixOf, rollDigits, type Student } from "@/lib/college";
import { saveProfile } from "@/lib/store";
import { IdCard } from "./IdCard";

/** Name and roll number. Year, department and college come from the mail and cannot be changed. */
export function Details({ s, start = { name: "", roll: "" }, act, onDone, children }: { s: Student; start?: { name: string; roll: string }; act: string; onDone: () => void; children?: React.ReactNode }) {
  const [name, setName] = useState(start.name);
  const [roll, setRoll] = useState(start.roll);
  const [bad, setBad] = useState<{ name?: string; roll?: string }>({});
  const form = useRef<HTMLFormElement>(null);
  const send = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const wrong: typeof bad = {};
    if (!name.trim()) wrong.name = "Enter your name.";
    if (roll.length !== 7) wrong.roll = roll ? `Enter all 7 digits after ${prefixOf(s)}.` : "Enter the rest of your roll number.";
    if (!wrong.name && !wrong.roll) {
      const no = await saveProfile({ mail: s.mail, name: name.trim(), roll });
      if (!no) return onDone();
      wrong.roll = no;
    }
    setBad(wrong);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
  };
  const fixed = (label: string, value: string) => <div className="line line--set"><span>{label}</span><output>{value}</output></div>;
  return (
    <>
      <form ref={form} className="room__form" onSubmit={send} noValidate>
        <div className="line">
          <label htmlFor="d-name">Name</label>
          <input id="d-name" value={name} placeholder="ASVAND" autoComplete="name" maxLength={60} aria-invalid={!!bad.name} aria-describedby={bad.name ? "d-name-bad" : undefined}
            onChange={(e) => {
              setName(e.target.value.toUpperCase());
              setBad((b) => ({ ...b, name: "" }));
            }} />
          {bad.name && <p id="d-name-bad" className="line__bad">{bad.name}</p>}
        </div>
        <div className="line">
          <label htmlFor="d-roll">Roll number</label>
          <div className="line__roll" data-bad={!!bad.roll}>
            <span id="d-roll-pre">{prefixOf(s)}</span>
            <input id="d-roll" value={roll} placeholder="1801035" inputMode="numeric" autoComplete="off" aria-invalid={!!bad.roll} aria-describedby={bad.roll ? "d-roll-pre d-roll-bad" : "d-roll-pre"}
              onChange={(e) => {
                setRoll(rollDigits(e.target.value, s));
                setBad((b) => ({ ...b, roll: "" }));
              }} />
          </div>
          {bad.roll && <p id="d-roll-bad" className="line__bad">{bad.roll}</p>}
        </div>
        <div className="room__pair">{fixed("Year", s.year)}{fixed("Department", s.department)}</div>
        {fixed("College", COLLEGE)}
        {fixed("Mail", s.mail)}
        <div className="room__act"><button className="btn">{act}<Arrow /></button>{children}</div>
      </form>
      <IdCard s={s} name={name} roll={roll} />
    </>
  );
}
