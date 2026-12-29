import { noise1 } from "@/lib/voronoi";

/** The cursor from the logo. */
const ARROW = [
  "#..........", "##.........", "###........", "####.......", "#####......", "######.....", "#######....",
  "########...", "#########..", "##########.", "######.....", "##..###....", "#...###....", ".....###...", ".....###...",
];

type Shape = { pts: Float32Array; pink: boolean };
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Square dots that hold one figure after another. `at` says which: 1.4 is 40% of the way from the second to the third. */
export class Swarm {
  at = 0;
  /** 0: strewn over the whole view. 1: gathered. */
  gather = 0;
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
  private pink: string;

  constructor(private cv: HTMLCanvasElement, private figures: string[], private font: string) {
    this.c = cv.getContext("2d")!;
    this.pink = getComputedStyle(document.documentElement).getPropertyValue("--pink").trim();
  }

  resize(W: number, H: number) {
    const d = Math.min(devicePixelRatio || 1, 2);
    this.W = W;
    this.H = H;
    this.cv.width = Math.round(W * d);
    this.cv.height = Math.round(H * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
    const small = W < 700;
    this.N = small ? 1500 : 2600;
    const boxW = small ? W * 0.86 : W * 0.66, boxH = H * (small ? 0.3 : 0.42), cy = H * (small ? 0.32 : 0.34);
    this.cell = small ? 5.6 : Math.max(7, Math.min(W / 150, H / 82));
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
    const s = this.cell * 0.76, spread = Math.min(W, H) * 0.24, e = 1 - Math.exp(-dt * 10);
    const later: number[] = [];
    c.fillStyle = "#fff";
    for (let i = 0; i < N; i++) {
      const r1 = rnd[i * 5], r2 = rnd[i * 5 + 1], r3 = rnd[i * 5 + 2];
      const t = clamp((m - r1 * 0.45) / 0.55), g = smooth(t), arc = Math.sin(Math.PI * t);
      const a = r2 * 6.283 + arc * 1.8 + this.time * 0.15 * arc;
      let x = A.pts[i * 2] + (B.pts[i * 2] - A.pts[i * 2]) * g + Math.cos(a) * arc * spread * (0.25 + r3);
      let y = A.pts[i * 2 + 1] + (B.pts[i * 2 + 1] - A.pts[i * 2 + 1]) * g + Math.sin(a) * arc * spread * (0.25 + r3) * 0.8;
      const q = smooth(clamp((this.gather - r3 * 0.4) / 0.6));
      x = rnd[i * 5 + 3] * W * (1 - q) + x * q + Math.sin(this.time * 1.7 + i) * 0.7;
      y = (rnd[i * 5 + 4] * H * 1.1 + Math.sin(this.time * 0.4 + i) * 14) * (1 - q) + y * q + Math.cos(this.time * 1.4 + i * 1.7) * 0.7;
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
      else c.fillRect(x, y, s, s);
    }
    c.fillStyle = this.pink;
    for (let i = 0; i < later.length; i += 2) c.fillRect(later[i], later[i + 1], s, s);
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
