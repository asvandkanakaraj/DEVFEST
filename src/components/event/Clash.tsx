"use client";

import Link from "next/link";
import { hrefOf } from "@/content/events";
import { usePlan } from "@/lib/store";

/** The events this student already has a ticket for that overlap with event `index`. */
export function useBooked(index: number) {
  const plan = usePlan();
  return plan[index].clashes.filter((k) => plan[k].booked);
}

/** Which events run at the same time. `onAgree`: asked for before registering over one that is already booked. */
export function Clash({ index, onAgree }: { index: number; onAgree?: () => void }) {
  const plan = usePlan(), booked = useBooked(index), { clashes } = plan[index];
  if (!clashes.length) return null;
  const links = (list: number[]) => list.map((k) => (
    <li key={k}><Link href={hrefOf(k)}>{plan[k].event.name}</Link><span>{plan[k].event.when.split(", ").at(-1)}</span></li>
  ));
  return (
    <div className="clash" data-booked={booked.length > 0} role={booked.length ? "alert" : undefined}>
      <p>{booked.length ? "You already have a ticket at this time." : "Runs at the same time as"}</p>
      <ul>{links(booked.length ? booked : clashes)}</ul>
      {booked.length > 0 && onAgree && <button type="button" className="chip" onClick={onAgree}>Register anyway</button>}
    </div>
  );
}
