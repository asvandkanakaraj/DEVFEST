import gsap from "gsap";
import { setDigits } from "@/lib/digit-sdf";
import { noise1, type Box } from "@/lib/voronoi";

/** What the timeline tells the glass behind it. */
export type Handover = { crack: number };

/** Length of the timeline. The stage decides how long each part of it takes. */
export const TIMELINE = 5.8;
/** When 21 starts to turn into 12. */
const SWAP = 5.05;
/** January 2027 opens on a Friday; weeks start on Monday. */
const FIRST = 4;
const at7 = (d: number) => [(d - 1 + FIRST) % 7, Math.floor((d - 1 + FIRST) / 7)] as const;

/**
 * A calendar page. It tips up out of the dark, the days are struck out one after another, slower
 * and slower, and stop before the 20th. The cursor wanders, then picks that day: the view falls into
 * its square. One step sideways is the 21st; it lands hard enough to crack the screen, and its
 * digits trade places to become the number of the next section.
 */
export function buildTimeline(root: HTMLElement, W: number, H: number, num: Box, font: string, out: Handover) {
  const q = gsap.utils.selector(root);
  const one = (s: string) => q(s)[0] as unknown as SVGElement;
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const jolt = (at: number, by = 10) => tl.to(q(".tl__stage"), { keyframes: { x: [0, -by, by * 0.7, -by * 0.4, 0], y: [0, by * 0.8, -by * 0.5, by * 0.2, 0] }, duration: 0.16 }, at);
  const css = getComputedStyle(document.documentElement);
  const pink = css.getPropertyValue("--pink").trim(), ink = css.getPropertyValue("--ink").trim();

  const twelve = setDigits("12", font, num);
  const old = setDigits("20", font, num, twelve.size);
  const next = setDigits("21", font, num, twelve.size);
  const lift = -H * 0.1;

  // ---- the page, in px from the centre of the view
  const tall = W < H;
  const cw = tall ? W * 0.13 : Math.min(W * 0.112, H * 0.21), ch = H * (tall ? 0.092 : 0.128);
  // so close that one square fills the view, and its digits are the size of the number to come
  const near = Math.max((1.22 * H) / ch, (1.06 * W) / cw);
  const size = twelve.size / near;
  const x0 = -cw * 3.5, y0 = -ch * 2.5 + H * 0.07;
  const mid = (d: number) => [x0 + (at7(d)[0] + 0.5) * cw, y0 + (at7(d)[1] + 0.5) * ch] as const;
  const days = q(".cal__day") as unknown as SVGGElement[];
  days.forEach((g, i) => {
    const d = i + 1, [cx, cy] = mid(d);
    const [rect, text, stroke] = [g.children[0], g.children[1], g.children[2]];
    gsap.set(rect, { attr: { x: cx - cw / 2, y: cy - ch / 2, width: cw, height: ch }, fill: pink, fillOpacity: 0 });
    // 20 and 21 sit exactly as the large digits will
    const o = d === 20 ? old : d === 21 ? next : null;
    gsap.set(text, { attr: { x: o ? cx + o.x[0] / near : cx, y: cy + (o ? o.baseline / near : size * 0.43), "font-size": size, "text-anchor": o ? "start" : "middle" }, fill: "#fff", opacity: 1 });
    const r = noise1(d, 71) * 0.1, sx = cw * 0.36, sy = ch * 0.3;
    if (stroke) gsap.set(stroke, { attr: { d: `M${cx - sx} ${cy + sy * (1 - r)}Q${cx - sx * 0.1} ${cy + sy * r * 3} ${cx + sx} ${cy - sy * (1 - r)}`, "stroke-width": Math.max(2.5, ch * 0.05) }, strokeDashoffset: 1 });
  });
  const head = tall ? W * 0.115 : Math.min(H * 0.105, W * 0.07);
  gsap.set(one(".cal__month"), { attr: { x: x0, y: y0 - ch * 0.62, "font-size": head } });
  gsap.set(one(".cal__year"), { attr: { x: -x0, y: y0 - ch * 0.62, "font-size": head } });
  q(".cal__week text").forEach((t, i) => gsap.set(t, { attr: { x: x0 + (i + 0.5) * cw, y: y0 - ch * 0.17, "font-size": tall ? 11 : 15 } }));

  const cam = one(".cal"), svg = one(".tl__svg"), arrow = one(".cal__arrow");
  const into = (d: number) => ({ scale: near, x: -mid(d)[0] * near, y: lift - mid(d)[1] * near });
  gsap.set(cam, { svgOrigin: "0 0", scale: 1, x: 0, y: 0, autoAlpha: 1 });
  gsap.set(svg, { transformPerspective: H * 1.5, transformOrigin: "50% 60%" });

  // ---- it tips up out of the dark, and the squares drop into place
  tl.fromTo(svg, { rotationX: 62, y: H * 0.3, scale: 1.12 }, { rotationX: 24, y: H * 0.03, scale: 1, duration: 0.8, ease: "power2.out" }, 0);
  tl.to(svg, { rotationX: 0, y: 0, duration: 1.25, ease: "sine.inOut" }, 0.8);
  days.forEach((g, i) => tl.fromTo(g, { opacity: 0, y: -H * 0.16 }, { opacity: 1, y: 0, duration: 0.2, ease: "power3.out" }, 0.04 + at7(i + 1)[1] * 0.07 + noise1(i, 73) * 0.2));
  tl.fromTo(q(".cal__month, .cal__year, .cal__week"), { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.07 }, 0.3);

  // ---- the days before: struck out fast, then slower and slower
  for (let d = 1; d <= 19; d++) {
    const s = 0.72 + 0.62 * (d / 19) + 0.5 * (d / 19) ** 7;
    tl.to(days[d - 1].children[2], { strokeDashoffset: 0, duration: 0.045 + 0.05 * (d / 19) ** 6, ease: "power2.out" }, s);
    tl.to(days[d - 1].children[1], { opacity: 0.32, duration: 0.05 }, s + 0.03);
  }

  // ---- the cursor is not sure, then it is
  const spot = (d: number) => ({ x: mid(d)[0] + cw * 0.12, y: mid(d)[1] + ch * 0.1 });
  const k = ch / 36;
  gsap.set(arrow, { svgOrigin: "0 0", scale: k, autoAlpha: 1, x: W * 0.6, y: H * 0.5 });
  tl.fromTo(arrow, { x: W * 0.6, y: H * 0.5 }, { ...spot(29), duration: 0.24, ease: "power2.inOut" }, 1.62);
  tl.to(arrow, { ...spot(23), duration: 0.17, ease: "power2.inOut" }, 1.9);
  tl.to(arrow, { ...spot(19), duration: 0.15, ease: "power2.inOut" }, 2.1);
  tl.to(arrow, { ...spot(20), duration: 0.1, ease: "power3.out" }, 2.29);
  // it all goes quiet around the day
  tl.to(days.filter((_, i) => i !== 19), { opacity: 0.22, duration: 0.18 }, 2.24);
  tl.to(q(".cal__month, .cal__year, .cal__week"), { opacity: 0.22, duration: 0.18 }, 2.24);
  const [box20, num20] = [days[19].children[0], days[19].children[1]];
  tl.to(arrow, { scale: k * 0.76, duration: 0.04 }, 2.46).to(arrow, { scale: k, duration: 0.06 }, 2.5);
  tl.to(box20, { fillOpacity: 1, duration: 0.02 }, 2.49).to(num20, { fill: ink, duration: 0.02 }, 2.49);
  jolt(2.49, 7);

  // ---- into the square
  tl.fromTo(cam, { scale: 1, x: 0, y: 0 }, { ...into(20), duration: 0.5, ease: "expo.in", immediateRender: false }, 2.62);
  tl.to(arrow, { x: W * 0.8, y: H * 0.9, scale: k * 5, duration: 0.42, ease: "power3.in" }, 2.66).to(arrow, { autoAlpha: 0, duration: 0.01 }, 3.08);
  // squares that have left the view cost a lot to draw at this scale
  const far = days.filter((_, i) => at7(i + 1)[1] !== 3), row = days.filter((_, i) => at7(i + 1)[1] === 3 && i !== 19 && i !== 20);
  const rest = [...q(".cal__month, .cal__year, .cal__week"), ...far];
  tl.to(rest, { opacity: 0, duration: 0.14 }, 2.86).set(rest, { display: "none" }, 3.0).set(row, { display: "none" }, 3.06);
  jolt(3.12, 16);
  const month = q(".tl__month [data-l]") as HTMLElement[];
  gsap.set(q(".tl__month"), { fontSize: Math.min(H * 0.17, W * 0.135), top: H / 2 + lift + num.h / 2 + H * 0.035, color: ink });
  gsap.set(month, { yPercent: 120, x: 0, y: 0, rotation: 0 });
  gsap.set(q(".tl__copy"), { autoAlpha: 0 });
  const name = (at: number, copy: string) => {
    month.forEach((l, i) => tl.fromTo(l, { yPercent: 120 }, { yPercent: 0, duration: 0.2, ease: "expo.out", immediateRender: false }, at + i * 0.02));
    tl.fromTo(q(copy), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, at + 0.16).to(q(copy), { autoAlpha: 0, duration: 0.05 }, at + 0.62);
  };
  name(3.12, ".tl__copy--a");

  // ---- one square to the right
  month.forEach((l, i) => tl.to(l, { yPercent: 120, duration: 0.1, ease: "power2.in" }, 3.76 + i * 0.01));
  tl.set(days[20], { opacity: 1 }, 3.7).set(q(".tl__month"), { color: "#fff" }, 3.94);
  tl.to(cam, { ...into(21), duration: 0.34, ease: "power4.in" }, 3.84);
  jolt(4.18, 28);
  out.crack = 0;
  tl.fromTo(out, { crack: 0 }, { crack: 0.34, duration: 0.16, ease: "expo.out" }, 4.18);
  name(4.22, ".tl__copy--b");

  // the same digits, now free to move
  const two = one('[data-new="2"]'), uno = one('[data-new="1"]');
  gsap.set(q(".tl__new .tl__digit"), { attr: { "font-size": twelve.size } });
  gsap.set(two, { attr: { x: next.x[0], y: next.baseline }, x: 0, y: 0, fill: "#fff" });
  gsap.set(uno, { attr: { x: next.x[1], y: next.baseline }, x: 0, y: 0, fill: "#fff" });
  gsap.set(one(".tl__new"), { autoAlpha: 0, y: lift });
  tl.set(one(".tl__new"), { autoAlpha: 1 }, 4.4).set(cam, { autoAlpha: 0 }, 4.4);

  // the digits trade places: 21 becomes 12
  tl.to(out, { crack: 1, duration: 0.5, ease: "power2.in" }, SWAP - 0.05);
  month.forEach((l, i) => tl.to(l, { y: H * 0.9, rotation: (noise1(i, 43) - 0.5) * 200, duration: 0.4, ease: "power2.in" }, SWAP - 0.1 + noise1(i, 44) * 0.16));
  tl.to(one(".tl__new"), { y: 0, duration: 0.6, ease: "power2.inOut" }, SWAP);
  tl.to(two, { x: twelve.x[1] - next.x[0], duration: 0.6, ease: "back.inOut(1.6)" }, SWAP);
  tl.to(uno, { x: twelve.x[0] - next.x[1], duration: 0.6, ease: "back.inOut(1.6)" }, SWAP);
  tl.to(two, { keyframes: { y: [0, -H * 0.2, 0], easeEach: "sine.inOut" }, duration: 0.6 }, SWAP);
  tl.to(uno, { keyframes: { y: [0, H * 0.2, 0], easeEach: "sine.inOut" }, duration: 0.6 }, SWAP);
  tl.to([two, uno], { fill: pink, duration: 0.12 }, SWAP + 0.45);
  tl.to({}, { duration: TIMELINE - SWAP - 0.6 }, SWAP + 0.6);
  return tl;
}
