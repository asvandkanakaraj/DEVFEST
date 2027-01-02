"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Btn } from "@/components/ui/Btn";
import { hrefOf } from "@/content/events";
import { setDraft, useDraft } from "@/lib/draft";
import type { Slot } from "@/lib/slots";
import { usePlan } from "@/lib/store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Plan = ReturnType<typeof usePlan>;
type Block = { i: number; slot: Slot; lane: number };
const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(Math.floor(m) % 60).padStart(2, "0")}`;

/** The days, each with its events in as few lanes as their times allow. */
function daysOf(plan: Plan) {
  const blocks = plan.flatMap(({ slot }, i) => (slot ? [{ i, slot, lane: 0 }] : [])).sort((a, b) => a.slot.from - b.slot.from || a.i - b.i);
  return [...new Set(blocks.map((b) => b.slot.day))].sort((a, b) => a - b).map((day) => {
    const ends: number[] = [], list: Block[] = blocks.filter((b) => b.slot.day === day);
    for (const b of list) {
      const free = ends.findIndex((end) => end <= b.slot.from);
      b.lane = free < 0 ? ends.length : free;
      ends[b.lane] = b.slot.to;
    }
    return { day, list, lanes: ends.length };
  });
}

/**
 * The student's own schedule: the events they hold tickets for and the ones they are trying out. A tried
 * event pushes out whatever it clashes with, also a ticket, so they can see what a change would open up.
 */
function useMine(plan: Plan) {
  const draft = useDraft();
  const tried = draft.map((slug) => plan.findIndex((p) => p.event.slug === slug)).filter((i) => i >= 0 && !plan[i].booked);
  const hits = (i: number, list: number[]) => list.some((k) => plan[i].clashes.includes(k));
  const tickets = plan.flatMap((p, i) => (p.booked ? [i] : []));
  const chosen = [...tickets.filter((i) => !hits(i, tried)), ...tried];
  const open = plan.flatMap((_, i) => (!chosen.includes(i) && !hits(i, chosen) ? [i] : []));
  const save = (list: number[]) => setDraft(list.map((i) => plan[i].event.slug));
  const pick = (i: number) => {
    if (tried.includes(i)) return save(tried.filter((k) => k !== i));
    const rest = tried.filter((k) => !plan[i].clashes.includes(k));
    save(plan[i].booked ? rest : [...rest, i]);
  };
  return { tried, chosen, open, pushed: tickets.filter((i) => !chosen.includes(i)), pick, clear: () => save([]) };
}

/**
 * Both days on one board. Time itself draws it: a line runs from the first hour to the last and every event
 * grows with it. `mine`: start with the student's own schedule. `head`: what stands next to the button.
 */
export function Planner({ head, mine: first = false, here = -1 }: { head: React.ReactNode; mine?: boolean; here?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const plan = usePlan(), my = useMine(plan);
  const [mine, setMine] = useState(first);
  const [picked, setPicked] = useState(-1);
  const [over, setOver] = useState(-1);
  const at = over < 0 ? picked : over, p = mine ? undefined : plan[at];
  const days = daysOf(plan), slots = days.flatMap((d) => d.list.map((b) => b.slot));
  const start = Math.floor(Math.min(...slots.map((s) => s.from)) / 60), end = Math.ceil(Math.max(...slots.map((s) => s.to)) / 60), hours = end - start;
  const part = (m: number) => (m - start * 60) / (hours * 60);
  const names = (list: number[]) => list.map((k) => plan[k].event.name).join(" · ");

  const { contextSafe } = useGSAP({ scope: root });
  /** Runs the time line over `els` once. */
  const run = contextSafe((els: HTMLElement[], sec: number) => {
    gsap.killTweensOf(els);
    const now = els.map((d) => d.querySelector(".plan__now")!);
    gsap.fromTo(els, { "--t": 0 }, {
      "--t": 1, duration: sec, ease: "power1.inOut",
      onStart: () => els.forEach((d) => (d.dataset.run = "true")),
      onUpdate() {
        const text = clock((start + this.ratio * hours) * 60);
        now.forEach((n) => (n.textContent = text));
      },
      onComplete: () => els.forEach((d) => delete d.dataset.run),
    });
  });
  useGSAP(
    () => {
      const els = gsap.utils.toArray<HTMLElement>(".plan__day", root.current);
      const mm = gsap.matchMedia();
      // on phones the days stand under one another, so each waits until it is seen
      mm.add({ wide: "(min-width: 64rem)", ok: "(prefers-reduced-motion: no-preference)" }, (c) => {
        const { wide, ok } = c.conditions as { wide: boolean; ok: boolean };
        if (!ok) return;
        if (first) return run(els, 1.5);
        gsap.set(els, { "--t": 0 });
        (wide ? [els] : els.map((d) => [d])).forEach((set) => ScrollTrigger.create({ trigger: set[0], start: "top 72%", once: true, onEnter: () => run(set, 2.2) }));
      });
    },
    { scope: root, dependencies: [days.length] },
  );
  const turn = () => {
    setMine(!mine);
    setPicked(-1);
    setOver(-1);
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches) run(gsap.utils.toArray<HTMLElement>(".plan__day", root.current), 1.3);
  };

  const stateOf = (i: number) => {
    if (mine) return my.chosen.includes(i) ? "in" : my.open.includes(i) ? "open" : "out";
    return !p ? undefined : i === at ? "on" : p.clashes.includes(i) ? "clash" : "off";
  };
  const say: Record<string, string> = { in: "In your schedule.", open: "You can join.", out: "Clashes with your schedule." };

  return (
    <div ref={root} className="plan__all">
      <div className="plan__top">
        {head}
        <Btn tone={mine ? "line" : "pink"} onClick={turn}>{mine ? "Show all events" : "View your schedule"}</Btn>
      </div>
      <div className="plan__board" data-mine={mine} style={{ "--hours": hours } as React.CSSProperties} onPointerLeave={() => setOver(-1)}>
        {days.map(({ day, list, lanes }) => (
          <div key={day} className="plan__day" style={{ "--lanes": lanes } as React.CSSProperties}>
            <h3>{day} Jan</h3>
            <div className="plan__hours" aria-hidden>
              {Array.from({ length: hours + 1 }, (_, h) => <span key={h} style={{ "--a": h / hours } as React.CSSProperties}>{hour(start + h)}</span>)}
              <b className="plan__now" />
            </div>
            <ul className="plan__field">
              {list.map(({ i, slot, lane }) => {
                const { event, booked, clashes } = plan[i], state = stateOf(i);
                return (
                  <li key={event.slug} className="plan__block" data-state={state} data-booked={booked} style={{ "--a": part(slot.from), "--b": part(slot.to), "--lane": lane } as React.CSSProperties}>
                    <button
                      type="button" aria-pressed={mine ? state === "in" : i === picked}
                      aria-label={`${event.name}, ${event.when.split(", ")[1]}.${booked ? " You have a ticket." : ""} ${mine ? say[state!] : clashes.length ? `Same time as ${names(clashes)}.` : ""}`}
                      onClick={() => {
                        setPicked(!mine && i === picked ? -1 : i);
                        if (mine) my.pick(i);
                      }}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)}
                    >
                      <span className="plan__name">{event.name}</span>
                      <span className="plan__time">{booked ? "Your ticket" : `${clock(slot.from)} to ${clock(slot.to)}`}</span>
                      <i aria-hidden />
                    </button>
                  </li>
                );
              })}
              <li className="plan__line" aria-hidden />
            </ul>
          </div>
        ))}
      </div>
      <div className="plan__note" data-on={picked >= 0 || mine}>
        <p aria-live="polite">
          {mine ? (
            <>
              <b>{my.chosen.length ? names(my.chosen) : "Nothing in your schedule yet"}</b>
              {my.pushed.length > 0 && `This clashes with your ticket for ${names(my.pushed)}. `}
              {!my.chosen.length ? "Pick an event. Whatever clashes with it is crossed out." : my.open.length > 3 ? `You can still join the ${my.open.length} events marked with a plus.` : my.open.length ? `You can still join: ${names(my.open)}` : "Nothing else fits. Pick a crossed out event to swap."}
            </>
          ) : p ? (
            <><b>{p.event.name}</b>{p.event.when.split(", ")[1]}. {p.clashes.length ? `Same time as: ${names(p.clashes)}` : "Nothing else runs at this time."}</>
          ) : <><b>Some events overlap</b>Pick one to see what runs at the same time.</>}
        </p>
        {mine && my.tried.length > 0 && <button type="button" className="quiet" onClick={my.clear}>Clear</button>}
        {picked >= 0 && picked !== here && <Btn tone="line" href={hrefOf(picked)}>View event</Btn>}
      </div>
    </div>
  );
}
