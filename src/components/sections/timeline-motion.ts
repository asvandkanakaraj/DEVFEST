import gsap from "gsap";
import { setDigits } from "@/lib/digit-sdf";
import { noise1, type Box } from "@/lib/voronoi";

/** What the timeline tells the glass behind it. */
export type Handover = { crack: number };

/** Length of the timeline, in screens of scroll. */
export const TIMELINE = 4.2;
/** When 21 starts to turn into 12. */
const SWAP = 3.45;

/**
 * Two dates, held back. A line crosses the dark and opens to a slit with only a slice of the digits
 * in it; it waits; then it is thrown open. The second time it cracks the screen, and the digits of
 * 21 trade places to become the number of the next section.
 */
export function buildTimeline(root: HTMLElement, W: number, H: number, num: Box, font: string, out: Handover) {
  const q = gsap.utils.selector(root);
  const one = (s: string) => q(s)[0] as unknown as SVGElement;
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const jolt = (at: number, by = 10) => tl.to(q(".tl__stage"), { keyframes: { x: [0, -by, by * 0.7, -by * 0.4, 0], y: [0, by * 0.8, -by * 0.5, by * 0.2, 0] }, duration: 0.16 }, at);

  const twelve = setDigits("12", font, num);
  const old = setDigits("20", font, num, twelve.size);
  const next = setDigits("21", font, num, twelve.size);
  const lift = -H * 0.1;
  const two = one('[data-new="2"]'), uno = one('[data-new="1"]');
  gsap.set(q(".tl__digit"), { attr: { "font-size": twelve.size } });
  q("[data-old]").forEach((t, k) => gsap.set(t, { attr: { x: old.x[k], y: old.baseline } }));
  gsap.set(two, { attr: { x: next.x[0], y: next.baseline }, x: 0, y: 0, fill: "#fff" });
  gsap.set(uno, { attr: { x: next.x[1], y: next.baseline }, x: 0, y: 0, fill: "#fff" });
  gsap.set(one(".tl__date"), { autoAlpha: 1, y: lift });
  gsap.set(one(".tl__new"), { autoAlpha: 0, y: lift });

  // the slit: a window on the digits, with a pink line along each edge
  const rect = one(".tl__window"), [top, bottom] = q(".tl__edge") as HTMLElement[];
  const full = num.h / 2 + twelve.size * 0.06;
  gsap.set(rect, { attr: { x: -W, y: lift, width: W * 2, height: 0 } });
  gsap.set([top, bottom], { y: H / 2 + lift, scaleX: 0, autoAlpha: 1 });
  const slit = (at: number, from: number, to: number, duration: number, ease: string) => {
    const o = { ease, duration, immediateRender: false };
    tl.fromTo(rect, { attr: { y: lift - from, height: from * 2 } }, { attr: { y: lift - to, height: to * 2 }, ...o }, at);
    tl.fromTo(top, { y: H / 2 + lift - from }, { y: H / 2 + lift - to, ...o }, at);
    tl.fromTo(bottom, { y: H / 2 + lift + from }, { y: H / 2 + lift + to, ...o }, at);
  };
  const month = q(".tl__month [data-l]") as HTMLElement[];
  gsap.set(q(".tl__month"), { fontSize: Math.min(H * 0.2, W * 0.24), top: H / 2 + lift + num.h / 2 + H * 0.03 });
  gsap.set(month, { yPercent: 120, x: 0, y: 0, rotation: 0 });
  gsap.set(q(".tl__copy"), { autoAlpha: 0 });
  const reveal = (at: number, digits: SVGElement, copy: string, hard: number) => {
    const crack = num.h * 0.11;
    slit(at, 0, crack * 0.55, 0.3, "power1.inOut");
    // the slice slides past, never enough to read it
    tl.fromTo(digits, { x: W * 0.07 }, { x: -W * 0.012, duration: 0.72, immediateRender: false }, at);
    slit(at + 0.44, crack * 0.55, crack, 0.2, "steps(3)");
    slit(at + 0.74, crack, full, 0.11, "expo.out");
    tl.to(digits, { x: 0, duration: 0.09, ease: "expo.out" }, at + 0.74);
    jolt(at + 0.76, hard);
    tl.fromTo([top, bottom], { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.06, immediateRender: false }, at + 0.86);
    month.forEach((l, i) => tl.fromTo(l, { yPercent: 120 }, { yPercent: 0, duration: 0.2, ease: "expo.out", immediateRender: false }, at + 0.84 + i * 0.022));
    tl.fromTo(q(copy), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, at + 1.04).to(q(copy), { autoAlpha: 0, duration: 0.05 }, at + 1.36);
  };

  tl.fromTo([top, bottom], { scaleX: 0 }, { scaleX: 1, duration: 0.28, ease: "power3.inOut" }, 0.04);
  reveal(0.34, one(".tl__date"), ".tl__copy--a", 12);
  // shut again
  month.forEach((l, i) => tl.to(l, { yPercent: 120, duration: 0.12, ease: "power2.in" }, 1.72 + i * 0.012));
  tl.to([top, bottom], { autoAlpha: 1, duration: 0.04 }, 1.76);
  slit(1.8, full, 0, 0.16, "expo.in");
  tl.set(one(".tl__date"), { autoAlpha: 0 }, 1.97).set(one(".tl__new"), { autoAlpha: 1 }, 1.97);
  reveal(2.02, one(".tl__new"), ".tl__copy--b", 26);
  out.crack = 0;
  tl.fromTo(out, { crack: 0 }, { crack: 0.34, duration: 0.16, ease: "expo.out" }, 2.8);
  tl.set(rect, { attr: { y: -H * 2, height: H * 4 } }, 3.0);

  // the digits trade places: 21 becomes 12
  tl.to(out, { crack: 1, duration: 0.5, ease: "power2.in" }, SWAP - 0.05);
  month.forEach((l, i) => tl.to(l, { y: H * 0.9, rotation: (noise1(i, 43) - 0.5) * 200, duration: 0.4, ease: "power2.in" }, SWAP - 0.1 + noise1(i, 44) * 0.16));
  tl.to(one(".tl__new"), { y: 0, duration: 0.6, ease: "power2.inOut" }, SWAP);
  tl.to(two, { x: twelve.x[1] - next.x[0], duration: 0.6, ease: "back.inOut(1.6)" }, SWAP);
  tl.to(uno, { x: twelve.x[0] - next.x[1], duration: 0.6, ease: "back.inOut(1.6)" }, SWAP);
  tl.to(two, { keyframes: { y: [0, -H * 0.2, 0], easeEach: "sine.inOut" }, duration: 0.6 }, SWAP);
  tl.to(uno, { keyframes: { y: [0, H * 0.2, 0], easeEach: "sine.inOut" }, duration: 0.6 }, SWAP);
  const pink = getComputedStyle(document.documentElement).getPropertyValue("--pink").trim();
  tl.to([two, uno], { fill: pink, duration: 0.12 }, SWAP + 0.45);
  tl.to({}, { duration: TIMELINE - SWAP - 0.6 }, SWAP + 0.6);
  return tl;
}
