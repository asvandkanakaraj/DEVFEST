"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { EventArt } from "@/components/art/EventArt";
import { eventAt, hrefOf } from "@/content/events";
import { scroller } from "@/lib/scroll";
import { BROWSE, OPEN, shown, trip, type OpenDetail } from "@/lib/trip";

type Rect = { x: number; y: number; w: number; h: number };
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rect, b: Rect, t: number): Rect => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const view = (): Rect => ({ x: 0, y: 0, w: document.documentElement.clientWidth, h: innerHeight });
/** Where the drawing rests while the glass fills the view. */
const middle = (): Rect => {
  const v = view(), w = Math.min(v.w * 0.62, v.h * 0.8), h = w * 0.65;
  return { x: (v.w - w) / 2, y: (v.h - h) / 2, w, h };
};
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const frames = (n: number, then: () => void) => {
  if (n) requestAnimationFrame(() => frames(n - 1, then));
  else then();
};

/**
 * A pane of glass that lives above every page. Opening an event, the clicked tile lifts off, grows until
 * it fills the view and frosts over; behind it the page changes; then it clears. Going back runs the
 * other way and ends in the event's own card.
 */
export function GlassTrip() {
  const root = useRef<HTMLDivElement>(null);
  const [art, setArt] = useState(0);
  const router = useRouter();
  const path = usePathname();
  const arrived = useRef<(path: string) => void>(() => {});

  useEffect(() => arrived.current(path), [path]);

  useEffect(() => {
    const el = root.current!;
    const pane = el.querySelector<HTMLElement>(".trip__pane")!, veil = el.querySelector<HTMLElement>(".trip__veil")!, line = el.querySelector<HTMLElement>(".trip__art")!;
    let film: gsap.core.Timeline | undefined, here = location.pathname, goal = "", full = false, spare = 0;

    const lay = (r: Rect, radius: number, frost: number) => {
      pane.style.transform = `translate(${r.x}px, ${r.y}px)`;
      pane.style.width = `${r.w}px`;
      pane.style.height = `${r.h}px`;
      pane.style.borderRadius = `${radius}px`;
      pane.style.setProperty("--frost", frost.toFixed(3));
    };
    const draw = (r: Rect) => (line.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / 800}, ${r.h / 520})`);
    const begin = (i: number) => {
      film?.kill();
      clearTimeout(spare);
      flushSync(() => setArt(i));
      el.hidden = false;
      full = false;
      trip.event = i;
      trip.covered = true;
      scroller.lenis?.stop();
      gsap.set([pane, line], { opacity: 1 });
      gsap.set(veil, { opacity: 0 });
    };
    const end = () => {
      clearTimeout(spare);
      el.hidden = true;
      goal = "";
      trip.home = null;
      document.querySelectorAll<HTMLElement>("[data-hero-art]").forEach((c) => (c.style.visibility = ""));
      scroller.lenis?.start();
      if (trip.covered) shown();
    };

    /** The event's page is ready behind the glass: the drawing flies to its place and the glass clears. */
    const clear = () => {
      const seat = document.querySelector<HTMLElement>("[data-hero-art]"), to = seat ? rectOf(seat) : middle(), from = middle(), k = { t: 0, f: 1 };
      if (seat) seat.style.visibility = "hidden";
      film = gsap.timeline({ onComplete: end });
      film.to(k, { t: 1, duration: 0.8, ease: "expo.inOut", onUpdate: () => draw(blend(from, to, k.t)) }, 0);
      film.to(k, { f: 0, duration: 0.85, ease: "power2.inOut", onUpdate: () => lay(view(), 0, k.f) }, 0.12);
      film.call(shown, [], 0.35);
      film.to(pane, { opacity: 0, duration: 0.2 }, 0.85);
    };
    /** The cards stand again behind the glass: it shrinks into its own card. */
    const land = (i: number) => {
      const card = document.querySelectorAll<HTMLElement>("#events-cards .ecard")[i];
      if (!card) return end();
      const v = view(), to = rectOf(card), seat = card.querySelector(".ecard__front canvas"), at = seat ? rectOf(seat) : to, from = middle(), k = { t: 0 };
      const radius = parseFloat(getComputedStyle(card).borderRadius) || 0;
      shown();
      film = gsap.timeline({
        onComplete: () => {
          end();
          card.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
        },
      });
      film.to(k, { t: 1, duration: 0.95, ease: "expo.inOut", onUpdate: () => {
        lay(blend(v, to, k.t), radius * Math.min(1, k.t * 3), 1 - k.t);
        draw(blend(from, at, k.t));
      } }, 0);
      film.to([pane, line], { opacity: 0, duration: 0.22 }, 0.9);
    };
    const settle = () => {
      if (!full || here !== goal) return;
      const i = trip.event ?? 0;
      goal = "";
      if (here !== "/") return frames(2, clear);
      const go = () => {
        clearTimeout(spare);
        trip.home = null;
        frames(2, () => land(i));
      };
      if (home) return go();
      trip.home = go;
      // never leave anyone behind the glass
      spare = window.setTimeout(go, 5000);
    };
    // the cards can be ready before the glass has filled the view
    let home = false;
    const wait = () => {
      home = false;
      trip.home = () => {
        home = true;
        settle();
      };
    };

    const open = (e: Event) => {
      const { i, from } = (e as CustomEvent<OpenDetail>).detail;
      if (trip.covered) return;
      if (calm()) {
        trip.event = i;
        return router.push(hrefOf(i));
      }
      const r0 = rectOf(from), drawing = from.querySelector(".ecard__front canvas, canvas"), mid = middle();
      const a0 = drawing ? rectOf(drawing) : { x: r0.x + r0.w * 0.2, y: r0.y + r0.h * 0.2, w: r0.w * 0.6, h: r0.w * 0.39 };
      const radius = parseFloat(getComputedStyle(from).borderRadius) || 0, k = { t: 0 };
      begin(i);
      goal = hrefOf(i);
      // a card under the mouse is white: the glass takes over from there
      gsap.set(veil, { opacity: from.dataset.on === "true" ? 1 : 0 });
      film = gsap.timeline();
      const step = () => {
        lay(blend(r0, view(), k.t), radius * (1 - Math.max(0, k.t - 0.75) * 4), k.t);
        draw(blend(a0, mid, k.t));
      };
      step();
      film.to(veil, { opacity: 0, duration: 0.4, ease: "power1.out" }, 0);
      film.to(k, { t: 1, duration: 1.05, ease: "expo.inOut", onUpdate: step }, 0);
      film.call(() => {
        full = true;
        router.push(hrefOf(i));
        settle();
      }, [], 1.05);
    };
    const browse = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      if (trip.covered) return;
      trip.event = i;
      if (calm()) return router.push("/#events", { scroll: false });
      begin(i);
      goal = "/";
      wait();
      const seat = document.querySelector<HTMLElement>("[data-hero-art]"), r = seat && rectOf(seat);
      // from its place on the page if that is in view, or else out of the glass
      const near = r && r.y + r.h > 0 && r.y < innerHeight, from = near ? r : middle(), k = { t: 0 };
      if (near) seat!.style.visibility = "hidden";
      else gsap.fromTo(line, { opacity: 0 }, { opacity: 1, duration: 0.4 });
      const step = () => {
        lay(view(), 0, k.t);
        draw(blend(from, middle(), k.t));
      };
      step();
      film = gsap.timeline();
      film.to(k, { t: 1, duration: 0.6, ease: "power3.inOut", onUpdate: step });
      film.call(() => {
        full = true;
        router.push("/#events", { scroll: false });
        settle();
      });
    };
    // the browser's own back button: the glass is simply there, then shrinks into the card
    const pop = () => {
      const i = eventAt(here);
      if (location.pathname === here) return;
      if (location.pathname === "/" && i >= 0) {
        trip.event = i;
        if (calm()) return;
        begin(i);
        goal = "/";
        wait();
        full = true;
        lay(view(), 0, 1);
        draw(middle());
      } else {
        film?.kill();
        end();
      }
    };
    arrived.current = (p) => {
      here = p;
      // on any other page the way back to the card is forgotten
      if (p !== "/" && eventAt(p) < 0) trip.event = null;
      settle();
    };
    window.addEventListener(OPEN, open);
    window.addEventListener(BROWSE, browse);
    window.addEventListener("popstate", pop);
    return () => {
      film?.kill();
      clearTimeout(spare);
      window.removeEventListener(OPEN, open);
      window.removeEventListener(BROWSE, browse);
      window.removeEventListener("popstate", pop);
    };
  }, [router]);

  return (
    <div ref={root} className="trip" hidden aria-hidden>
      <div className="trip__pane">
        <span className="trip__edge" />
        <span className="trip__shine" />
        <span className="trip__veil" />
      </div>
      <EventArt index={art} weight={5} className="trip__art" />
    </div>
  );
}
