"use client";

import { useEffect, useRef, useState } from "react";
import { EventArt } from "@/components/art/EventArt";
import { Cta } from "@/components/ui/Cta";
import { events } from "@/content/devfest";
import { scroller } from "@/lib/scroll";

const NAME = "devfest:event";

/** Opens the details of event `i`, from anywhere on the page. */
export const openEvent = (i: number) => window.dispatchEvent(new CustomEvent(NAME, { detail: i }));

export function EventDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    const open = (e: Event) => {
      setI((e as CustomEvent<number>).detail);
      scroller.lenis?.stop();
      ref.current?.showModal();
    };
    window.addEventListener(NAME, open);
    return () => window.removeEventListener(NAME, open);
  }, []);
  const e = events[i];
  const facts = [["When", e.when], ["Team", e.team], ["Prize", e.prize]].filter((f) => f[1]);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="event-title" data-lenis-prevent onClose={() => scroller.lenis?.start()} onClick={(ev) => ev.target === ev.currentTarget && ref.current?.close()}>
      <div className="dialog__in">
        <EventArt index={i} className="dialog__art" />
        <div>
          <p className="dialog__kind">{e.kind}</p>
          <h3 id="event-title" className="display">{e.name}</h3>
        </div>
        <p className="heading">{e.tagline}</p>
        {e.details && <p className="copy">{e.details}</p>}
        {facts.length > 0 && <dl className="dialog__facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="heading">{v}</dd></div>)}</dl>}
        {e.rules && <ul className="dialog__rules">{e.rules.map((r) => <li key={r}>{r}</li>)}</ul>}
        <div className="dialog__act">
          <Cta href={e.register} />
          <button type="button" className="dialog__x" onClick={() => ref.current?.close()}>Close</button>
        </div>
      </div>
    </dialog>
  );
}
