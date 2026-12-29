import { noise1 } from "@/lib/voronoi";

/** The cursor from the logo. */
const ARROW = [
  "#..........", "##.........", "###........", "####.......", "#####......", "######.....", "#######....",
  "########...", "#########..", "##########.", "######.....", "##..###....", "#...###....", ".....###...", ".....###...",
];

/** One lit sphere, drawn once and stamped for every dot. */
function ball(body: string, light: string, shade: string) {
  const cv = document.createElement("canvas"), R = 16;
  cv.width = cv.height = R * 2;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(R * 0.68, R * 0.6, R * 0.05, R, R, R);
  g.addColorStop(0, light);
  g.addColorStop(0.35, body);
  g.addColorStop(0.7, body);
  g.addColorStop(1, shade);
  c.fillStyle = g;
  c.arc(R, R, R - 0.5, 0, 6.2832);
  c.fill();
  return cv;
}

type Shape = { pts: Float32Array; pink: boolean };
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Share of the way out at which the blast goes off (IMPACT / OUTRO of the city). */
const HIT = 0.95 / 3.5;
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Small spheres that hold one figure after another. `at` says which: 1.4 is 40% of the way from the second to the third. */
export class Swarm {
  at = 0;
  /** 0: nothing yet. Then the dots fly out of the blast; 1: gathered into the first figure. */
  burst = 0;
  /** Where the blast is, as shares of the view. */
  centre = { x: 0.4, y: 0.7 };
  pointer: { x: number; y: number } | null = null;
  private c: CanvasRenderingContext2D;
  private shapes: Shape[] = [];
  private N = 0;
  private cell = 8;
  private W = 0;
  private H = 0;
  private rnd: Float32Array = new Float32Array(0);
  private push: Float32Array = new Float32Array(0);
  private time = 0;
  private last = 0;
  private raf = 0;
  private balls: { pink: HTMLCanvasElement; white: HTMLCanvasElement };

  constructor(private cv: HTMLCanvasElement, private figures: string[], private font: string) {
    this.c = cv.getContext("2d")!;
    this.balls = { pink: ball(getComputedStyle(document.documentElement).getPropertyValue("--pink").trim(), "#ffd3e8", "#6d0b3b"), white: ball("#f4f4ef", "#ffffff", "#77717d") };
  }

  resize(W: number, H: number) {
    const d = Math.min(devicePixelRatio || 1, 2);
    this.W = W;
    this.H = H;
    this.cv.width = Math.round(W * d);
    this.cv.height = Math.round(H * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    const small = W < 700;
    this.N = small ? 480 : 820;
    const boxW = small ? W * 0.86 : W * 0.66, boxH = H * (small ? 0.3 : 0.42), cy = H * (small ? 0.32 : 0.34);
    this.cell = small ? 8 : Math.max(9, Math.min(W / 118, H / 66));
    this.shapes = [this.arrow(W / 2, cy, boxH), ...this.figures.map((t, i) => this.text(t, W / 2, cy, boxW, boxH, i % 2 === 1))];
    if (this.rnd.length !== this.N * 5) {
      this.rnd = Float32Array.from({ length: this.N * 5 }, (_, i) => noise1(i, 131));
      this.push = new Float32Array(this.N * 2);
    }
    this.draw(0);
  }

  /** Every dot gets a place; a figure with fewer places than dots stacks them. */
  private deal(places: [number, number][], pink: boolean): Shape {
    const pts = new Float32Array(this.N * 2);
    // a fixed shuffle, so neighbours do not travel together
    const order = places.map((_, i) => i).sort((a, b) => noise1(a, 57) - noise1(b, 57));
    for (let i = 0; i < this.N; i++) pts.set(places[order[Math.floor((i / this.N) * places.length)]], i * 2);
    return { pts, pink };
  }
  private arrow(cx: number, cy: number, h: number) {
    const u = h / ARROW.length, k = Math.max(1, Math.round(u / this.cell)), s = u / k;
    const out: [number, number][] = [];
    ARROW.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ch === "#") for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) out.push([cx + (i - 5.2) * u + (a + 0.5) * s, cy - h / 2 + j * u + (b + 0.5) * s]);
    }));
    return this.deal(out, true);
  }
  private text(t: string, cx: number, cy: number, w: number, h: number, pink: boolean) {
    const cv = document.createElement("canvas");
    const x = cv.getContext("2d", { willReadFrequently: true })!;
    x.font = `200px ${this.font}`;
    const m = x.measureText(t);
    const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const s = Math.min(w / tw, h / th);
    cv.width = Math.ceil(tw * s);
    cv.height = Math.ceil(th * s);
    x.setTransform(s, 0, 0, s, 0, 0);
    x.font = `200px ${this.font}`;
    x.fillText(t, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    const px = x.getImageData(0, 0, cv.width, cv.height).data;
    const out: [number, number][] = [];
    for (let j = this.cell / 2; j < cv.height; j += this.cell)
      for (let i = this.cell / 2; i < cv.width; i += this.cell)
        if (px[(Math.floor(j) * cv.width + Math.floor(i)) * 4 + 3] > 120) out.push([cx - cv.width / 2 + i, cy - cv.height / 2 + j]);
    return this.deal(out, pink);
  }

  private draw(dt: number) {
    const { c, W, H, N, rnd, push } = this;
    if (!this.shapes.length) return;
    this.time += dt;
    c.clearRect(0, 0, W, H);
    const k = Math.min(this.shapes.length - 2, Math.floor(this.at)), m = this.at - k;
    const A = this.shapes[k], B = this.shapes[k + 1];
    const s = Math.max(4, this.cell * 0.56), e = 1 - Math.exp(-dt * 10);
    const later: number[] = [];
    for (let i = 0; i < N; i++) {
      const r1 = rnd[i * 5], r3 = rnd[i * 5 + 2];
      const t = clamp((m - r1 * 0.35) / 0.65), g = smooth(t);
      let x = A.pts[i * 2] + (B.pts[i * 2] - A.pts[i * 2]) * g;
      let y = A.pts[i * 2 + 1] + (B.pts[i * 2 + 1] - A.pts[i * 2 + 1]) * g;
      if (this.burst < 1) {
        const fly = 1 - (1 - clamp((this.burst - HIT) / 0.4)) ** 3, home = smooth(clamp((this.burst - 0.64 - r3 * 0.12) / 0.24));
        if (fly <= 0) continue;
        const ox = this.centre.x * W, oy = this.centre.y * H;
        const sx = ox + (rnd[i * 5 + 3] * 1.1 - 0.05) * W * fly - ox * fly, sy = oy + (rnd[i * 5 + 4] * 1.1 - 0.05) * H * fly - oy * fly;
        x = sx + (x - sx) * home;
        y = sy + (y - sy) * home;
      }
      let ox = 0, oy = 0;
      if (this.pointer) {
        const dx = x - this.pointer.x, dy = y - this.pointer.y, d = Math.hypot(dx, dy) || 1;
        if (d < 110) {
          const f = (1 - d / 110) ** 2 * 62;
          ox = (dx / d) * f;
          oy = (dy / d) * f;
        }
      }
      push[i * 2] += (ox - push[i * 2]) * e;
      push[i * 2 + 1] += (oy - push[i * 2 + 1]) * e;
      x += push[i * 2] - s / 2;
      y += push[i * 2 + 1] - s / 2;
      if (t > 0.5 ? B.pink : A.pink) later.push(x, y);
      else c.drawImage(this.balls.white, x, y, s, s);
    }
    for (let i = 0; i < later.length; i += 2) c.drawImage(this.balls.pink, later[i], later[i + 1], s, s);
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.draw(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
