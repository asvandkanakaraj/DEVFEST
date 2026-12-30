import gsap from "gsap";
import { scroller } from "./scroll";

/** Scroll between two stops of an act, in screens. */
export const STEP = 0.7;
/** A scroll this long (in screens) is enough to set the next move off. */
const NUDGE = 0.06;

/** A gap this long between two turns of the wheel (ms) makes the second a new scroll. */
const PAUSE = 260;
/** Once the last stop stands, a scroll that never pauses may leave after this long (ms); a wild one waits longer. */
const REST = 600, WILD = 3500;
/** Scrolling this far (px) against a move turns it round; less is only a trembling hand. */
const TURN = 10;

/** A hand that scrolls at this speed (px a second) gets the normal pace. */
const NORMAL = 800;
/** Pace for a scrolling speed: a wide middle is normal, the ends are calm and quick. */
function paceOf(v: number) {
  if (v < 450) return 0.55 + 0.45 * Math.max(0, (v - 120) / 330);
  if (v < 1700) return 1;
  return 1 + 1.6 * Math.min(1, (v - 1700) / 4300);
}

/** Keys that scroll, and which way. */
const KEYS: Record<string, number> = { ArrowDown: 1, PageDown: 1, End: 1, ArrowUp: -1, PageUp: -1, Home: -1 };

/** A resting place of an act: where its playhead stands, and the seconds the move there takes. */
export type Stop = { u: number; sec: number };
export type Act = { el: HTMLElement; stops: Stop[]; seek: (u: number) => void };
type Live = Act & { head: { t: number }; end: number[]; tween?: gsap.core.Tween };
type Place = { act: Live; k: number; y: number };

/**
 * Scrolling here only says "next" or "back". A small scroll starts the move to the next stop; the page
 * glides along and further scrolling waits until it is done, but it does set the pace: a hurried hand
 * plays the move faster, a slow one slower, anything in between at its normal speed. Scrolling the
 * other way does not wait: the move stops where it is and plays back to where it came from. On touch screens
 * the page keeps its native scroll, and the moves follow.
 */
class Acts {
  private acts: Live[] = [];
  private at = 0;
  private free = false;
  private touch = false;
  /** The move being played: it carries the page and ends the wait. */
  private move?: gsap.core.Timeline;
  /** How fast the hand scrolls, in px a second, evened out. */
  private speed = NORMAL;
  private seen = { y: 0, t: 0 };
  /** At the last stop: what is left of the scroll that led here must not carry the page on. A new scroll
   * leaves at once, one that just goes on leaves after a rest. */
  private hold = false;
  /** When the last move came to its end. */
  private stood = 0;
  /** The size of one turn of the wheel in px, evened out over a short and a longer while. In a dying
   * scroll the first runs well below the second. */
  private lately = 0;
  private usual = 0;
  private wheel = 0;
  /** The stop the current move left, and which way it runs: 1 down, -1 up. */
  private from = 0;
  private dir = 0;
  /** Scrolling against the move so far, in px. */
  private against = 0;
  /** Touch: which way the page runs, and where it last changed its mind. */
  private way = 0;
  private pivot = 0;

  add(act: Act) {
    let t = 0;
    const live: Live = { ...act, head: { t: 0 }, end: act.stops.map((s) => (t += s.sec)) };
    this.acts = [...this.acts, live].sort((a, b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top);
    // a page opened part of the way down starts there, with everything before it already played
    this.at = this.nearest(window.scrollY);
    this.free = this.beyond(window.scrollY);
    this.show(this.at, 0, live);
    return () => {
      live.tween?.kill();
      this.acts = this.acts.filter((a) => a !== live);
      if (this.acts.length) return;
      this.drop();
      this.hold = this.free = false;
    };
  }

  /** Connects to the running smooth scroller. */
  listen() {
    const lenis = scroller.lenis;
    if (!lenis) return () => {};
    const wheel = () => (this.touch = false);
    let finger = 0;
    const touch = (e: TouchEvent) => {
      this.touch = true;
      finger = e.touches[0].clientY;
    };
    // only while the page is held at the last stop; elsewhere the page itself tells
    const drag = (e: TouchEvent) => {
      if (this.touch && this.busy && this.dir > 0 && e.touches[0].clientY - finger > 24) this.release();
    };
    const key = (e: KeyboardEvent) => {
      const on = e.target as Element, way = e.key === " " ? (e.shiftKey ? -1 : 1) : KEYS[e.key];
      if (!way || !this.busy || way !== -this.dir || on.closest("dialog") || (e.key === " " && on.closest("a, button, summary"))) return;
      e.preventDefault();
      this.turn();
    };
    const size = () => {
      const p = this.places()[this.at];
      if (p && !this.free && !this.touch) lenis.scrollTo(p.y, { immediate: true, force: true });
    };
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("touchmove", drag, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("resize", size);
    const off = lenis.on("scroll", () => this.scrolled());
    return () => {
      off();
      this.drop();
      document.documentElement.style.overflow = "";
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", drag);
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", size);
    };
  }

  /** A move is playing, counted from the moment it is made: its first frame comes a little later. */
  private get busy() {
    return !!this.move && this.move.progress() < 1;
  }

  /**
   * Asked for every turn of the wheel: true if it must not move the page. `when` is the time of the
   * event itself, so a slow frame does not look like a pause.
   */
  blocks(when: number, delta: number) {
    if (!this.acts.length) return false;
    const pause = when - this.wheel;
    this.wheel = when;
    this.feel(Math.abs(delta), pause);
    const px = Math.abs(delta), even = (v: number, ms: number) => (pause > PAUSE ? px : v + (px - v) * (1 - Math.exp(-pause / ms)));
    this.lately = even(this.lately, 80);
    this.usual = even(this.usual, 350);
    const steady = this.lately > this.usual * 0.8;
    const other = Math.sign(delta) === -this.dir;
    this.against = other ? this.against + Math.abs(delta) : 0;
    if (this.busy) return this.against < TURN || this.turn();
    if (pause > PAUSE || other || (steady && when - this.stood > (this.speed < 1900 ? REST : WILD))) this.hold = false;
    return this.hold;
  }

  private drop() {
    this.move?.kill();
    this.move = undefined;
  }

  /** Stops the move where it is and plays it back. False if the page is free to scroll on instead. */
  private turn() {
    this.against = 0;
    if (this.from !== this.at) {
      this.go(this.from);
      return true;
    }
    // it was only settling on the last stop from the free part below
    this.drop();
    this.hold = false;
    this.free = window.scrollY > (this.places().at(-1)?.y ?? 0) + 2;
    return false;
  }

  /** Touch: lets go of the page held at the last stop and takes it back. */
  private release() {
    this.drop();
    document.documentElement.style.overflow = "";
    this.go(this.from);
    this.way = -1;
    window.scrollTo({ top: this.places()[this.at].y, behavior: "smooth" });
  }

  /** Takes in one bit of scrolling: `px` in `ms`. Quick to notice haste, slower to calm down again. */
  private feel(px: number, ms: number) {
    if (ms > 1200) this.speed = NORMAL;
    else if (ms > 0) this.speed += (px / (ms / 1000) - this.speed) * (1 - Math.exp(-ms / (px / ms > this.speed / 1000 ? 130 : 480)));
    const pace = paceOf(this.speed);
    this.move?.timeScale(pace);
    this.acts.forEach((a) => a.tween?.timeScale(pace));
  }

  /** Stands at stop `k` of the act on `el` at once, with nothing left to play. */
  settle(el: HTMLElement, k: number) {
    const p = this.places().find((q) => q.act.el === el && q.k === k);
    if (!p) return;
    window.scrollTo({ top: p.y, behavior: "instant" });
    this.land();
  }

  /**
   * Straight to a section, for the menu: nothing plays on the way, every act stands as if it had been
   * watched. False if there are no acts, so the page may scroll as usual.
   */
  leap(target: Element) {
    if (!this.acts.length) return false;
    this.drop();
    this.hold = false;
    const y = Math.round(target.getBoundingClientRect().top + window.scrollY);
    window.scrollTo({ top: y, behavior: "instant" });
    this.land();
    // last: it reports a scroll at once, which would set off a move if the new place were not known yet
    scroller.lenis?.scrollTo(y, { immediate: true, force: true });
    return true;
  }

  private land() {
    this.at = this.nearest(window.scrollY);
    this.free = this.beyond(window.scrollY);
    this.show(this.at, 0);
  }

  private places(): Place[] {
    const vh = window.innerHeight;
    return this.acts.flatMap((act) => {
      const top = act.el.getBoundingClientRect().top + window.scrollY;
      const step = act.stops.length > 1 ? (act.el.offsetHeight - vh) / (act.stops.length - 1) : 0;
      return act.stops.map((_, k) => ({ act, k, y: Math.round(top + k * step) }));
    });
  }
  private nearest(y: number) {
    const ps = this.places();
    return ps.reduce((b, p, i) => (Math.abs(p.y - y) < Math.abs(ps[b].y - y) ? i : b), 0);
  }
  private beyond(y: number) {
    return y > (this.places().at(-1)?.y ?? 0) + window.innerHeight * 0.1;
  }

  private scrolled() {
    const lenis = scroller.lenis, ps = this.places();
    if (!lenis || !ps.length || this.busy) return;
    const y = window.scrollY, vh = window.innerHeight, last = ps.length - 1;
    if (this.touch) {
      // swipes run about twice as fast as a wheel
      const t = performance.now();
      this.feel(Math.abs(y - this.seen.y) / 2, t - this.seen.t);
      const way = Math.sign(y - this.seen.y);
      if (way && way !== this.way) {
        this.way = way;
        this.pivot = this.seen.y;
      }
      this.seen = { y, t };
    }
    if (this.beyond(y)) {
      // a long swipe can run past the last stop before its move was seen
      if (this.at !== last && this.touch) return this.go(last, y);
      if (this.at !== last) this.show((this.at = last), 0.5);
      this.free = true;
      return;
    }
    if (this.free) {
      // back from the free part of the page: rest at the last stop first
      if (y > ps[last].y + 2) return;
      this.free = false;
      return this.go(last);
    }
    const here = ps[this.at], d = y - here.y;
    const next = ps[this.at + 1], prev = ps[this.at - 1];
    if (this.touch) {
      const playing = this.acts.some((a) => a.tween?.isActive());
      if (playing && this.from !== this.at && this.way === -this.dir && Math.abs(y - this.pivot) > vh * NUDGE) this.go(this.from);
      else if (next && this.way > 0 && d > (next.y - here.y) * 0.6) this.go(this.nearest(y), y);
      else if (prev && this.way < 0 && -d > (here.y - prev.y) * 0.6) this.go(this.nearest(y));
      return;
    }
    if (Math.abs(d) > vh * 1.3) this.go(this.nearest(y));
    else if (next && d > vh * NUDGE) this.go(this.at + 1);
    else if (prev && d < -vh * NUDGE) this.go(this.at - 1);
  }

  private go(i: number, from = 0) {
    const ps = this.places(), p = ps[i], end = i === ps.length - 1;
    this.dir = Math.sign(i - this.at) || -1;
    this.from = this.at;
    this.at = i;
    this.against = 0;
    const sec = this.show(i);
    if (this.touch) {
      if (end && from) this.catch(p.y, sec);
      return;
    }
    this.hold = end;
    // moved by key or scrollbar: no hand to follow
    if (performance.now() - this.wheel > 1200) this.speed = NORMAL;
    const glideFor = Math.min(1.1, Math.max(0.6, sec)), from0 = window.scrollY, way = { k: 0 };
    const to = (y: number) => scroller.lenis?.scrollTo(y, { immediate: true, force: true });
    this.move?.kill();
    this.move = gsap.timeline({
      onComplete: () => {
        this.stood = performance.now();
        // the page may have been moved by keyboard or scrollbar meanwhile
        if (Math.abs(window.scrollY - p.y) < window.innerHeight * 1.2) to(p.y);
        else requestAnimationFrame(() => this.scrolled());
      },
    });
    this.move.to(way, { k: 1, duration: glideFor, ease: "power3.out", onUpdate: () => to(from0 + (p.y - from0) * way.k) }, 0);
    this.move.to({}, { duration: Math.max(sec, glideFor) + (end ? 0.5 : 0.12) }, 0);
    this.feel(0, 0);
  }

  /** Touch: ends a swipe at the last stop and keeps the page there while its move plays. */
  private catch(y: number, sec: number) {
    const page = document.documentElement;
    page.style.overflow = "hidden";
    window.scrollTo(0, y);
    this.move?.kill();
    this.move = gsap.timeline({
      onComplete: () => {
        page.style.overflow = "";
        window.scrollTo(0, y);
      },
    });
    this.move.to({}, { duration: sec + 0.3 }).timeScale(paceOf(this.speed));
  }

  /** Plays every act to where it stands when stop `i` is current. Returns the longest move, in seconds. */
  private show(i: number, cap = 4.5, only?: Live) {
    const ps = this.places(), here = ps[i];
    if (!here) return 0;
    const mine = this.acts.indexOf(here.act);
    let longest = 0;
    this.acts.forEach((a, n) => {
      if (only && a !== only) return;
      const to = n < mine ? a.end[a.end.length - 1] : n > mine ? 0 : a.end[here.k];
      const back = to < a.head.t;
      const sec = Math.min(cap, Math.abs(to - a.head.t) * (back ? 0.6 : 1));
      a.tween?.kill();
      if (sec < 0.02) {
        a.head.t = to;
        a.seek(this.playhead(a));
        return;
      }
      a.tween = gsap.to(a.head, { t: to, duration: sec, ease: "none", onUpdate: () => a.seek(this.playhead(a)) });
      a.tween.timeScale(paceOf(this.speed));
      longest = Math.max(longest, sec);
    });
    return longest;
  }

  /** From seconds played to the act's own units. */
  private playhead(a: Live) {
    let u0 = 0, t0 = 0;
    for (let k = 0; k < a.stops.length; k++) {
      const { u } = a.stops[k], t1 = a.end[k];
      if (a.head.t <= t1 + 1e-6) return t1 > t0 ? u0 + ((u - u0) * (a.head.t - t0)) / (t1 - t0) : u;
      u0 = u;
      t0 = t1;
    }
    return u0;
  }
}

export const acts = new Acts();
