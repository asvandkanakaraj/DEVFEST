import gsap from "gsap";
import { scroller } from "./scroll";

/** Scroll between two stops of an act, in screens. */
export const STEP = 0.7;
/** A scroll this long (in screens) is enough to set the next move off. */
const NUDGE = 0.06;

/** A gap this long between two turns of the wheel (ms) makes the second a new scroll. */
const PAUSE = 260;

/** A resting place of an act: where its playhead stands, and the seconds the move there takes. */
export type Stop = { u: number; sec: number };
export type Act = { el: HTMLElement; stops: Stop[]; seek: (u: number) => void };
type Live = Act & { head: { t: number }; end: number[]; tween?: gsap.core.Tween };
type Place = { act: Live; k: number; y: number };

/**
 * Scrolling here only says "next" or "back". A small scroll starts the move to the next stop, and the
 * move always plays at its own speed; the page glides along and further scrolling waits until it is
 * done. On touch screens the page keeps its native scroll, and the moves follow at their own speed.
 */
class Acts {
  private acts: Live[] = [];
  private at = 0;
  private free = false;
  private touch = false;
  private until = 0;
  private timer = 0;
  /** At the last stop: the scroll that led here has to end before a new one may leave. */
  private hold = false;
  private wheel = 0;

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
    };
  }

  /** Connects to the running smooth scroller. */
  listen() {
    const lenis = scroller.lenis;
    if (!lenis) return () => {};
    const touch = () => (this.touch = true), wheel = () => (this.touch = false);
    const size = () => {
      const p = this.places()[this.at];
      if (p && !this.free && !this.touch) lenis.scrollTo(p.y, { immediate: true, force: true });
    };
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("resize", size);
    const off = lenis.on("scroll", () => this.scrolled());
    return () => {
      off();
      clearTimeout(this.timer);
      document.documentElement.style.overflow = "";
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", size);
    };
  }

  /** A move is playing. */
  private get busy() {
    return performance.now() < this.until;
  }

  /**
   * Asked for every turn of the wheel: true if it must not move the page. `when` is the time of the
   * event itself, so a slow frame does not look like a pause.
   */
  blocks(when: number) {
    const pause = when - this.wheel;
    this.wheel = when;
    if (this.busy) return true;
    if (pause > PAUSE) this.hold = false;
    return this.hold;
  }

  /** Goes straight to stop `k` of the act on `el`. */
  jump(el: HTMLElement, k: number) {
    const p = this.places().find((q) => q.act.el === el && q.k === k);
    if (p) scroller.lenis?.scrollTo(p.y, { ...glide, force: true });
  }

  /** The end of a glide: whatever stop is here plays to its place. */
  land() {
    this.at = this.nearest(window.scrollY);
    this.free = this.beyond(window.scrollY);
    this.show(this.at, 0.9);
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
    if (lenis.userData.glide) {
      const n = this.nearest(y);
      if (n !== this.at) this.show((this.at = n), 0.5);
      this.free = this.beyond(y);
      return;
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
      if (next && d > (next.y - here.y) * 0.6) this.go(this.nearest(y), y);
      else if (prev && -d > (here.y - prev.y) * 0.6) this.go(this.nearest(y));
      return;
    }
    if (Math.abs(d) > vh * 1.3) this.go(this.nearest(y));
    else if (next && d > vh * NUDGE) this.go(this.at + 1);
    else if (prev && d < -vh * NUDGE) this.go(this.at - 1);
  }

  private go(i: number, from = 0) {
    const ps = this.places(), p = ps[i], end = i === ps.length - 1;
    this.at = i;
    const sec = this.show(i);
    if (this.touch) {
      if (end && from) this.catch(p.y, sec);
      return;
    }
    const move = Math.min(1.1, Math.max(0.6, sec));
    const wait = Math.max(sec, move) + (end ? 0.5 : 0.12);
    this.hold = end;
    this.until = performance.now() + wait * 1000;
    scroller.lenis?.scrollTo(p.y, { duration: move, easing: (t) => 1 - (1 - t) ** 3, force: true, lock: true });
    clearTimeout(this.timer);
    // the page may have been moved by keyboard or scrollbar meanwhile
    this.timer = window.setTimeout(() => {
      if (Math.abs(window.scrollY - p.y) < window.innerHeight * 1.2) scroller.lenis?.scrollTo(p.y, { immediate: true, force: true });
      else this.scrolled();
    }, wait * 1000 + 20);
  }

  /** Touch: ends a swipe at the last stop and keeps the page there while its move plays. */
  private catch(y: number, sec: number) {
    const page = document.documentElement;
    this.until = performance.now() + (sec + 0.3) * 1000;
    page.style.overflow = "hidden";
    window.scrollTo(0, y);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      page.style.overflow = "";
      window.scrollTo(0, y);
    }, (sec + 0.3) * 1000);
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
/** Options for a scroll that passes over the stops without halting at them. */
export const glide = { duration: 1.6, userData: { glide: true }, onComplete: () => acts.land() };
