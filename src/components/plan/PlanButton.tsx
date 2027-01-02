"use client";

import { useEffect, useRef, useState } from "react";
import { Btn } from "@/components/ui/Btn";
import { events } from "@/content/events";
import { setDraft, useDraft } from "@/lib/draft";
import { scroller } from "@/lib/scroll";
import { usePlan } from "@/lib/store";
import { Planner } from "./Planner";

/** Opens the student's schedule over the page of event `index`, with that event already tried out in it. */
export function PlanButton({ index }: { index: number }) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const plan = usePlan(), draft = useDraft();
  useEffect(() => {
    if (!open) return;
    box.current!.showModal();
    scroller.lenis?.stop();
    return () => scroller.lenis?.start();
  }, [open]);
  const show = () => {
    const { slug } = events[index], rest = draft.filter((s) => s !== slug && !plan[index].clashes.some((k) => events[k].slug === s));
    if (!plan[index].booked) setDraft([...rest, slug]);
    setOpen(true);
  };
  return (
    <>
      <div><Btn tone="line" onClick={show}>View your schedule</Btn></div>
      {open && (
        <dialog ref={box} className="plan plan--over ink" aria-label="Your schedule" data-lenis-prevent onClose={() => setOpen(false)}
          onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a")) && box.current?.close()}>
          <Planner mine here={index} head={<h2 className="heading">Your schedule</h2>} />
          <button type="button" className="plan__close" aria-label="Close" onClick={() => box.current?.close()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </dialog>
      )}
    </>
  );
}
