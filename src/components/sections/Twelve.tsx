"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { EventArt } from "@/components/art/EventArt";
import type { ShatterScene } from "@/components/webgl/ShatterScene";
import { events, hrefOf } from "@/content/events";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { STEP, acts, type Stop } from "@/lib/acts";
import { numberBox, shatter, weigh, type Box, type Fracture, type Shard } from "@/lib/voronoi";
import { openEvent, trip } from "@/lib/trip";
import { loadType, monaFamily } from "@/lib/type";
import { useWebgl } from "@/lib/webgl";
import { board } from "@/lib/grid";
import { EventCards } from "./EventCards";
import { TimelineLayer, TimelineStill } from "./Timeline";
import { TIMELINE, buildTimeline, type Handover } from "./timeline-motion";

gsap.registerPlugin(useGSAP);

type Layout = { W: number; H: number; num: Box; glass: Fracture };

/** Lengths after the timeline, in its units: the glass comes through; it rearranges; the cards stand. */
const GLASS = 3.8, SORT = 2.3, CARDS = 0.9;
const TOTAL = TIMELINE + GLASS + SORT + CARDS;
/** Where the stage rests, and the seconds each move there takes. */
const STOPS: Stop[] = [
  { u: 2.38, sec: 3.2 }, // the calendar, with the cursor on the 20th
  { u: 3.55, sec: 1.7 }, // 20 January
  { u: 4.62, sec: 1.4 }, // 21 January
  { u: TIMELINE, sec: 1.4 }, // 21 has become 12
  { u: TIMELINE + GLASS * 0.92, sec: 3 }, // the glass is through
  { u: TOTAL - 0.4, sec: 2.8 }, // the cards stand
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const WEIGHTS = weigh(events);

/**
 * One still stage. First the timeline plays on it; its last hit cracks the screen, 21 turns into
 * 12, and the same cracks open into the twelve events. The number then leaves upwards, and the
 * pieces wander off, square up and settle as the twelve event cards.
 */
export function Twelve() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ShatterScene | null>(null);
  const film = useRef<gsap.core.Timeline | null>(null);
  const handover = useRef<Handover>({ crack: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const head = useRef(0);
  const reduced = useReducedMotion();
  const webgl = useWebgl();
  const [failed, setFailed] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [fonts, setFonts] = useState(false);
  const [ready, setReady] = useState(false);
  const animated = webgl && !reduced && !failed;

  // measure, and break the glass to fit the view
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight;
      const num = numberBox(W, H);
      setLayout((l) => (l && l.W === W && l.H === H ? l : { W, H, num, glass: shatter(W, H, num, WEIGHTS) }));
    });
    ro.observe(el);
    const css = getComputedStyle(document.documentElement);
    Promise.all([document.fonts.load(`40px ${css.getPropertyValue("--font-anton")}`), loadType(monaFamily())]).finally(() => setFonts(true));
    return () => ro.disconnect();
  }, []);

  const sync = () => {
    const el = root.current;
    if (!el) return;
    const u = head.current;
    const glass = Math.min(1, Math.max(0, (u - TIMELINE) / GLASS));
    film.current?.time(Math.min(u, TIMELINE));
    const late = u - TIMELINE - GLASS;
    const phase = u < TIMELINE ? "timeline" : late > SORT ? "cards" : "glass";
    if (el.dataset.phase !== phase) el.dataset.phase = phase;
    el.querySelectorAll(".ecard").forEach((c, i) => c.classList.toggle("is-near", u > 0.3 + i * 0.3));
    const live = glass > 0.24 && late < 0.3 ? "true" : "false";
    if (el.dataset.live !== live) el.dataset.live = live;
    const s = scene.current;
    if (!s) return;
    s.progress = glass;
    s.crack = phase === "timeline" ? handover.current.crack : 1;
    s.number = phase !== "timeline";
    s.rise = clamp(late / 0.95);
    s.sort = clamp((late - 0.45) / (SORT - 0.55));
    s.cards = phase === "cards";
  };

  useEffect(() => {
    if (!animated || !wrap.current) return;
    const off = acts.add({
      el: wrap.current, stops: STOPS,
      seek: (u) => {
        head.current = u;
        sync();
      },
    });
    // back from an event, or by a link to the events: straight to the cards, everything before them already played
    if (trip.event !== null || location.hash === "#events") {
      root.current!.dataset.quick = "true";
      acts.settle(wrap.current, STOPS.length - 1);
    }
    return off;
  }, [animated]);

  // without the stage the cards are a plain section
  useEffect(() => {
    if (animated || trip.event === null) return;
    document.getElementById("events")?.scrollIntoView();
    trip.event = null;
    trip.home?.();
  }, [animated]);

  // the timeline is measured in pixels, so it is rebuilt for every view size
  const W = layout?.W, H = layout?.H;
  useGSAP(
    () => {
      const el = root.current;
      if (!el || !animated || !fonts || !layout) return;
      film.current = buildTimeline(el, layout.W, layout.H, layout.num, getComputedStyle(document.documentElement).getPropertyValue("--font-anton"), handover.current);
      sync();
      return () => {
        film.current = null;
      };
    },
    { scope: root, dependencies: [animated, fonts, W, H], revertOnUpdate: true },
  );

  // the scene lives as long as the canvas; three.js loads separately from the page
  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!animated || !el || !cv) return;
    let gone = false;
    let io: IntersectionObserver | undefined;
    const lost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (scene.current && e.pointerType === "mouse")
        scene.current.pointer = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    };
    const leave = () => {
      if (scene.current) scene.current.pointer = { x: 9999, y: 9999 };
    };
    cv.addEventListener("webglcontextlost", lost);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    import("@/components/webgl/ShatterScene")
      .then((m) => {
        if (gone) return;
        const s = new m.ShatterScene(cv);
        // the words lie on the glass, so they move with it
        s.onPane = (i, css) => {
          const li = el.querySelectorAll<HTMLElement>(".twelve__cards .ecard")[i];
          if (li) li.style.transform = css;
        };
        scene.current = s;
        sync();
        io = new IntersectionObserver(([e]) => (e.isIntersecting ? s.start() : s.stop()));
        io.observe(el);
        setReady(true);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      io?.disconnect();
      cv.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, [animated]);

  useEffect(() => {
    if (!ready || !fonts || !layout || !scene.current) return;
    const probe = document.createElement("span");
    probe.className = "ecard__name";
    document.body.append(probe);
    const px = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    scene.current.layout(
      layout.W, layout.H, layout.num, layout.glass,
      events.map((e) => ({ name: e.name, workshop: e.kind === "Workshop" })),
      getComputedStyle(document.documentElement).getPropertyValue("--font-anton"), px,
      [...root.current!.querySelectorAll<HTMLElement>(".twelve__cards .ecard")],
    );
    if (trip.event === null) return;
    // let the glass scene draw its first frames before the pane above lets go
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => {
      trip.home?.();
      trip.event = null;
    })));
    return () => cancelAnimationFrame(raf);
  }, [ready, fonts, layout]);

  const hover = (i: number) => {
    if (scene.current) scene.current.hover = i;
  };
  // reached with the keyboard: play the stage to its end, where the cards stand
  const toCards = () => {
    if (wrap.current && root.current?.dataset.phase !== "cards") acts.settle(wrap.current, STOPS.length - 1);
  };
  const g = layout && board(layout.W, layout.H);

  return (
    <div ref={wrap} id="timeline" className="stagewrap" style={animated ? { height: `${100 + (STOPS.length - 1) * STEP * 100}svh` } : undefined}>
      {animated && <span id="events" className="stagewrap__cards" style={{ top: `${(STOPS.length - 1) * STEP * 100}svh` }} />}
      {!animated && <TimelineStill />}
      <section ref={root} className="twelve ink" data-mode={animated ? "gl" : "static"} data-ready={ready} data-live="false" data-phase="timeline" aria-label="Twelve challenges">
        {animated && <canvas ref={canvas} className="twelve__gl" aria-hidden />}
        <ul className="twelve__shards" aria-hidden={animated || undefined}>
          {events.map((e, i) => {
            const s = layout?.glass.shards[i];
            const at = layout && s ? { left: s.box.x + layout.W / 2, top: s.box.y + layout.H / 2, width: s.box.w, height: s.box.h } : undefined;
            const clip = layout && s ? `polygon(${inset(s, animated ? 0 : 4).map(([x, y]) => `${(x + layout.W / 2).toFixed(1)}px ${(y + layout.H / 2).toFixed(1)}px`).join(",")})` : undefined;
            return (
              <li key={e.name}>
                <Link href={hrefOf(i)} prefetch={false} className="shard" tabIndex={animated ? -1 : undefined} style={{ clipPath: clip }}
                  onNavigate={(ev) => {
                    ev.preventDefault();
                    openEvent(i, root.current!.querySelectorAll<HTMLElement>(".shard__in")[i]);
                  }} onPointerEnter={() => hover(i)} onPointerLeave={() => hover(-1)}
                  >
                  <span className="shard__in" style={at}>
                    {!animated && <EventArt index={i} weight={8} />}
                    <span className="ecard__name">{e.name}</span>
                    {!animated && e.kind === "Workshop" && <span className="tag" style={{ fontSize: "min(0.75rem, 2.6vw)", paddingBlock: 0 }} aria-hidden>Workshop</span>}
                    <span className="sr-only">, {e.kind}: {e.tagline}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <span className="twelve__num" style={{ fontSize: layout ? layout.num.h * 1.12 : 0 }} aria-hidden>{events.length}</span>
        {animated && layout && <TimelineLayer W={layout.W} H={layout.H} />}
        {animated && g && (
          <div className="twelve__cards">
            <h2 className="sr-only">Events</h2>
            <EventCards onFocus={toCards} onHover={hover} style={{ padding: `${g.padY}px ${g.padX}px`, gap: g.gap, gridTemplateColumns: `repeat(${g.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${g.rows}, minmax(0, 1fr))` }} />
          </div>
        )}
      </section>
      {!animated && (
        <section id="events" className="ink ecards--still" aria-label="Events">
          <EventCards />
        </section>
      )}
    </div>
  );
}

/** Pulls each corner toward the middle of the shard, for the gaps of the static version. */
function inset(s: Shard, by: number) {
  return s.poly.map(([x, y]) => {
    const dx = s.c[0] - x, dy = s.c[1] - y, l = Math.hypot(dx, dy) || 1;
    return [x + (dx / l) * by, y + (dy / l) * by];
  });
}
