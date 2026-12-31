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
/** The drawing itself, 800 by 520, inside whatever box holds it. */
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect(), k = Math.min(r.width / 800, r.height / 520), w = 800 * k, h = 520 * k;
  return { x: r.x + (r.width - w) / 2, y: r.y + (r.height - h) / 2, w, h };
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rect, b: Rect, t: number): Rect => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
/** Where a drawing waits that has no place on the page it comes from. */
const middle = (): Rect => {
  const W = document.documentElement.clientWidth, w = Math.min(W * 0.4, innerHeight * 0.6), h = w * 0.65;
  return { x: (W - w) / 2, y: (innerHeight - h) / 2, w, h };
};
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const frames = (n: number, then: () => void) => {
  if (n) requestAnimationFrame(() => frames(n - 1, then));
  else then();
};
const FADE = 0.26;

/** The address without /devfest, the same as usePathname() gives. */
const pathNow = () => location.pathname.replace(/^\/devfest(?=\/|$)/, "") || "/";

/**
 * Between the cards and an event's page: everything but the event's drawing goes dark, the page changes,
 * and the drawing glides to its place on the new page.
 */
export function Trip() {
  const root = useRef<HTMLDivElement>(null);
  const [art, setArt] = useState(0);
  const router = useRouter();
  const path = usePathname();
  const arrived = useRef<(path: string) => void>(() => {});

  useEffect(() => arrived.current(path), [path]);

  useEffect(() => {
    const el = root.current!;
    const dark = el.querySelector<HTMLElement>(".trip__dark")!, line = el.querySelector<HTMLElement>(".trip__art")!;
    let film: gsap.core.Timeline | undefined, here = pathNow(), goal = "", full = false, spare = 0, at = middle();

    const draw = (r: Rect) => {
      at = r;
      line.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / 800}, ${r.h / 520})`;
    };
    const begin = (i: number, to: string, from: Rect | null) => {
      film?.kill();
      clearTimeout(spare);
      flushSync(() => setArt(i));
      draw(from ?? middle());
      gsap.set(line, { opacity: from ? 1 : 0 });
      gsap.set(dark, { opacity: 0 });
      el.hidden = false;
      full = false;
      goal = to;
      trip.event = i;
      trip.covered = true;
      scroller.lenis?.stop();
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
    const leave = (i: number) => {
      film = gsap.timeline();
      film.to(dark, { opacity: 1, duration: FADE, ease: "power1.out" });
      film.call(() => {
        full = true;
        if (goal === "/") router.push("/#events", { scroll: false });
        else router.push(hrefOf(i));
        settle();
      });
    };
    /** The new page stands behind the dark: the drawing glides to `seat` and the light comes back. */
    const arrive = (seat: Element | null | undefined, hide: boolean, then?: () => void) => {
      const to = seat ? rectOf(seat) : at, from = at, k = { t: 0 };
      if (seat && hide) (seat as HTMLElement).style.visibility = "hidden";
      film = gsap.timeline({
        onComplete: () => {
          end();
          then?.();
        },
      });
      film.to(k, { t: 1, duration: 0.7, ease: "expo.inOut", onUpdate: () => draw(blend(from, to, k.t)) }, 0);
      film.to(dark, { opacity: 0, duration: 0.45, ease: "power1.inOut" }, 0.15);
      film.call(shown, [], 0.15);
      if (!hide) film.to(line, { opacity: 0, duration: 0.15 }, 0.65);
    };
    const settle = () => {
      if (!full || here !== goal) return;
      const i = trip.event ?? 0;
      goal = "";
      if (here !== "/") return frames(2, () => arrive(document.querySelector("[data-hero-art]"), true));
      const go = () => {
        clearTimeout(spare);
        trip.home = null;
        frames(2, () => {
          const card = document.querySelectorAll<HTMLElement>("#events-cards .ecard")[i];
          arrive(card?.querySelector("canvas"), false, () => card?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }));
        });
      };
      if (home) return go();
      trip.home = go;
      // never leave anyone in the dark
      spare = window.setTimeout(go, 5000);
    };
    // the cards can be ready before it is dark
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
      trip.event = i;
      if (calm()) return router.push(hrefOf(i));
      const drawing = from.querySelector("canvas"), r = rectOf(drawing ?? from);
      // a piece of the broken glass has its drawing painted on: start from the middle of the piece
      begin(i, hrefOf(i), drawing ? r : { x: r.x + r.w * 0.2, y: r.y + r.h * 0.2, w: r.w * 0.6, h: r.w * 0.39 });
      leave(i);
    };
    const browse = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      if (trip.covered) return;
      trip.event = i;
      if (calm()) return router.push("/#events", { scroll: false });
      const seat = document.querySelector<HTMLElement>("[data-hero-art]"), r = seat && rectOf(seat);
      const near = r && r.y + r.h > 0 && r.y < innerHeight;
      begin(i, "/", near ? r : null);
      if (near) seat!.style.visibility = "hidden";
      else gsap.to(line, { opacity: 1, duration: FADE });
      wait();
      leave(i);
    };
    // the browser's own back button: it is dark at once, then the same arrival
    const pop = () => {
      const i = eventAt(here);
      if (pathNow() === here) return;
      if (pathNow() === "/" && i >= 0) {
        trip.event = i;
        if (calm()) return;
        begin(i, "/", middle());
        gsap.set(dark, { opacity: 1 });
        wait();
        full = true;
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
      <div className="trip__dark" />
      <EventArt index={art} weight={5} className="trip__art" />
    </div>
  );
}
