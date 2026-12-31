/*
 * One small flat pixel sign per event: one colour, a softer second tone where two parts meet, and air
 * around it. Drawn with canvas so the glass texture, the cards and the event pages share it.
 */
import { noise1 } from "@/lib/voronoi";

type C = CanvasRenderingContext2D;
type P = [number, number];

/** The board in pixels, and how much of its box it takes. */
const W = 42, H = 26, FILL = 0.8;
/** Front faces: lit, half lit, and a cut that stays dark. */
const LIT = 1, MID = 2, CUT = 3;
const TONE = { [LIT]: 1, [MID]: 0.45 };

/** A grid of pixels to paint on. */
function board() {
  const g = new Uint8Array(W * H);
  const set = (x: number, y: number, v: number) => {
    if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = v;
  };
  /** Every pixel whose middle passes the test. */
  const where = (v: number, test: (x: number, y: number) => boolean) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test(x + 0.5, y + 0.5)) set(x, y, v);
  };
  const rect = (x: number, y: number, w: number, h: number, v = LIT) => where(v, (a, b) => a > x && a < x + w && b > y && b < y + h);
  const disc = (cx: number, cy: number, r: number, v = LIT, inner = 0) =>
    where(v, (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      return d <= r && d >= inner;
    });
  const poly = (pts: P[], v = LIT) =>
    where(v, (x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      }
      return inside;
    });
  /** A stroke `t` pixels thick through the points. */
  const line = (pts: P[], t = 2, v = LIT) =>
    pts.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = pts[i], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
      where(v, (x, y) => {
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
        return Math.hypot(x - ax - k * dx, y - ay - k * dy) <= t / 2;
      });
    });
  return { g, rect, disc, poly, line };
}
type B = ReturnType<typeof board>;

function maze({ rect }: B) {
  // outer wall, with a way in at the top left and a way out at the bottom right
  [[8, 0, 26, 2], [8, 6, 2, 20], [8, 24, 26, 2], [32, 0, 2, 20]].forEach(([x, y, w, h]) => rect(x, y, w, h));
  [[14, 2, 2, 10], [14, 10, 8, 2], [20, 5, 2, 5], [20, 5, 8, 2], [26, 5, 2, 13], [10, 16, 12, 2], [20, 16, 2, 5], [14, 21, 8, 2], [26, 18, 6, 2]].forEach(([x, y, w, h]) => rect(x, y, w, h));
  rect(28, 21, 3, 3, MID);
}
function brand({ rect, poly, disc, line }: B) {
  poly([[21, 26], [11, 14], [15, 5], [27, 5], [31, 14]]);
  line([[21, 26], [21, 14]], 1.4, CUT);
  disc(21, 13, 2.6, CUT);
  rect(14, 0, 14, 4, MID);
}
function motion({ rect, poly }: B) {
  rect(5, 17, 6, 7, MID);
  rect(13, 12, 6, 12);
  rect(21, 15, 6, 9, MID);
  rect(29, 6, 6, 18);
  rect(3, 24, 36, 2);
  poly([[4, 1], [4, 11], [12, 6]]);
}
function bug({ disc, line, rect }: B) {
  [[[15, 11], [8, 8], [6, 3]], [[14, 15], [5, 15]], [[15, 19], [8, 21], [6, 25]]].forEach((leg) => {
    line(leg as P[], 1.8, MID);
    line(leg.map(([x, y]) => [42 - x, y] as P), 1.8, MID);
  });
  line([[18, 4], [15, 0]], 1.6, MID);
  line([[24, 4], [27, 0]], 1.6, MID);
  disc(21, 6, 4.4, MID);
  disc(21, 16, 9.4);
  line([[21, 8], [21, 26]], 1.4, CUT);
  [[17, 13], [25, 13], [16, 19], [26, 19]].forEach(([x, y]) => rect(x - 1.5, y - 1.5, 3, 3, CUT));
}
function failure({ poly, rect, disc }: B) {
  poly([[21, 0], [40, 26], [2, 26]]);
  rect(19, 8, 4, 10, CUT);
  disc(21, 21.5, 2.3, CUT);
}
function design({ disc, rect, poly }: B) {
  disc(12, 9, 9, MID);
  rect(17, 11, 15, 15);
  poly([[31, 0], [41, 17], [22, 17]], CUT);
  poly([[31, 2], [39, 16], [23, 16]], MID);
}
function frontend({ rect, line }: B) {
  rect(3, 1, 36, 25);
  rect(3, 6, 36, 1, CUT);
  [6, 10, 14].forEach((x) => rect(x, 3, 2, 2, CUT));
  line([[15, 11], [9, 16], [15, 21]], 2.4, CUT);
  line([[27, 11], [33, 16], [27, 21]], 2.4, CUT);
  line([[23, 10], [19, 22]], 2.4, CUT);
}
function snake({ line, rect, disc }: B) {
  line([[27, 26], [34, 0]], 2, MID);
  line([[36, 26], [43, 0]], 2, MID);
  for (let i = 0; i < 4; i++) line([[28.8 + i * 1.75, 21 - i * 5.8], [36.8 + i * 1.75, 21 - i * 5.8]], 1.6, MID);
  line([[2, 23], [17, 23], [20, 20], [20, 17], [17, 14], [8, 14], [5, 11], [5, 8], [8, 5], [17, 5]], 4.6);
  disc(19, 5, 4.6);
  rect(19, 3, 2, 2, CUT);
  line([[23, 6], [27, 7]], 1.2, MID);
}
function startup({ poly, disc, rect }: B) {
  poly([[14, 13], [7, 22], [15, 21]], MID);
  poly([[28, 13], [35, 22], [27, 21]], MID);
  poly([[21, 0], [27, 7], [28, 12], [27, 21], [15, 21], [14, 12], [15, 7]]);
  disc(21, 10, 3.6, CUT);
  disc(21, 10, 1.6, MID);
  rect(17, 22, 8, 2, MID);
  poly([[17, 24], [25, 24], [21, 27]]);
}
function casefile({ disc, line }: B) {
  line([[26, 17], [37, 26]], 5, MID);
  disc(18, 12, 12);
  disc(18, 12, 9, CUT);
  disc(18, 12, 7, MID, 5.8);
  disc(18, 12, 4, MID, 2.8);
  line([[18, 12], [18, 19]], 1.4, MID);
}
function hacking({ rect, disc }: B) {
  disc(21, 9, 9, MID, 5);
  rect(12, 9, 4, 4, MID);
  rect(26, 9, 4, 4, MID);
  rect(8, 12, 26, 14);
  disc(21, 17.5, 3, CUT);
  rect(19.5, 18, 3, 5, CUT);
}
function agent({ rect, disc }: B) {
  rect(20, 3, 2, 3, MID);
  disc(21, 2, 2.2);
  rect(4, 12, 4, 8, MID);
  rect(34, 12, 4, 8, MID);
  rect(9, 6, 24, 20);
  [15, 27].forEach((x) => disc(x, 13, 3, CUT));
  rect(14, 19, 14, 4, CUT);
  [17, 21, 25].forEach((x) => rect(x - 1, 19, 1, 4, MID));
}

const ART = [maze, brand, motion, bug, failure, design, frontend, snake, startup, casefile, hacking, agent];

/** The sign as a W by H bitmap, one pixel each. `keep` leaves pixels out. */
function render(i: number, color: string, keep?: (x: number, y: number) => boolean) {
  const b = board();
  ART[i](b);
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const c = out.getContext("2d")!;
  c.fillStyle = color;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = b.g[y * W + x];
      if ((v !== LIT && v !== MID) || (keep && !keep(x, y))) continue;
      c.globalAlpha = TONE[v];
      c.fillRect(x, y, 1, 1);
    }
  return out;
}

/** Puts the bitmap in a box, sharp edged, at the largest size that fits. */
function place(c: C, art: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const s = Math.min(w / W, h / H) * FILL, smooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(art, x + (w - W * s) / 2, y + (h - H * s) / 2, W * s, H * s);
  c.imageSmoothingEnabled = smooth;
}

/** Draws event `i` fitted into a box. */
export function drawEventArt(c: C, i: number, x: number, y: number, w: number, h: number, color = "#fff") {
  place(c, render(i, color), x, y, w, h);
}

/**
 * Draws event `i` to fill its own canvas, part of the way: `upTo` (0 to 1) has that much of it assembled;
 * `run` draws only the pixels inside a slanting band that has travelled that far.
 */
export function traceEventArt(c: C, i: number, color: string, { upTo = 1, run }: { upTo?: number; run?: number }) {
  const { width: w, height: h } = c.canvas;
  c.clearRect(0, 0, w, h);
  const keep =
    run !== undefined
      ? (x: number, y: number) => {
          const at = (x + y) - (run % 150);
          return at > -5 && at <= 0;
        }
      // the pixels arrive from the top left, a little out of order
      : upTo < 1 ? (x: number, y: number) => ((x + y) / (W + H)) * 0.75 + noise1(y * W + x, 7) * 0.25 <= upTo : undefined;
  place(c, render(i, color, keep), 0, 0, w, h);
}
