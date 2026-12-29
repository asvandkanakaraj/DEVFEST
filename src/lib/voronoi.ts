/** Fracture geometry. Coordinates are CSS pixels from the centre of the view, y down. */
export type Pt = [number, number];
export type Box = { x: number; y: number; w: number; h: number };
export type Shard = { poly: Pt[]; c: Pt; box: Box; art: Box };
/** A piece with no event on it. `by` is the event shard it moves with. */
export type Splinter = { poly: Pt[]; c: Pt; by: number };
export type Fracture = { shards: Shard[]; splinters: Splinter[]; hub: Pt };

export function noise1(i: number, k: number) {
  const x = Math.sin(i * 91.7 + k * 47.3 + 1.9) * 24634.6345;
  return x - Math.floor(x);
}

/** Distance from a point to the outline, positive inside. Works for any simple polygon. */
function depth(poly: Pt[], x: number, y: number) {
  let m = Infinity;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    const ex = bx - ax, ey = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    m = Math.min(m, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside;
  }
  return inside ? m : -m;
}

/** The largest box of a given aspect that fits the shard, on screen, without touching the number. */
function placeBox(poly: Pt[], num: Box, W: number, H: number, aspect: number, maxW: number, margin: number): Box {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const x0 = Math.max(-W / 2, Math.min(...xs)), x1 = Math.min(W / 2, Math.max(...xs));
  const y0 = Math.max(-H / 2, Math.min(...ys)), y1 = Math.min(H / 2, Math.max(...ys));
  const N = 24;
  for (let w = maxW; w > 40; w *= 0.93) {
    const h = w / aspect;
    let best: Box | null = null;
    let score = -Infinity;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const cx = x0 + ((x1 - x0) * i) / N, cy = y0 + ((y1 - y0) * j) / N;
        const l = cx - w / 2, r = cx + w / 2, t = cy - h / 2, b = cy + h / 2;
        if (l < -W / 2 + margin || r > W / 2 - margin || t < -H / 2 + margin || b > H / 2 - margin) continue;
        if (r > num.x && l < num.x + num.w && b > num.y && t < num.y + num.h) continue;
        if (poly.some(([px, py]) => px > l && px < r && py > t && py < b)) continue;
        let m = Infinity;
        for (const [px, py] of [[l, t], [r, t], [l, b], [r, b], [cx, t], [cx, b], [l, cy], [r, cy]]) {
          m = Math.min(m, depth(poly, px, py));
          if (m < margin) break;
        }
        if (m >= margin && m > score) {
          score = m;
          best = { x: l, y: t, w, h };
        }
      }
    if (best) return best;
  }
  return { x: (x0 + x1) / 2 - 20, y: (y0 + y1) / 2 - 16, w: 40, h: 32 };
}

function centre(poly: Pt[]): Pt {
  let x = 0, y = 0, area = 0;
  poly.forEach((a, k) => {
    const b = poly[(k + 1) % poly.length];
    const z = a[0] * b[1] - b[0] * a[1];
    area += z;
    x += (a[0] + b[0]) * z;
    y += (a[1] + b[1]) * z;
  });
  return [x / (3 * area), y / (3 * area)];
}

/** Break patterns picked for how well the names fit. */
const SALT = { wide: 48, tall: 34 };
/** The pane is a little larger than the view, so no clean outer edge ever shows. */
const OVER = 26;

/** Where the events lie, clockwise from the top left, as shares of the view from its centre. */
const WIDE: Pt[] = [[-0.38, -0.31], [-0.13, -0.38], [0.13, -0.36], [0.38, -0.33], [0.39, -0.02], [0.37, 0.32], [0.14, 0.37], [-0.12, 0.38], [-0.37, 0.33], [-0.4, 0.02], [-0.25, -0.05], [0.25, 0.06]];
const TALL: Pt[] = [[-0.33, -0.42], [0, -0.42], [0.33, -0.41], [0.33, -0.23], [0, -0.23], [-0.33, -0.23], [-0.33, 0.23], [0, 0.23], [0.33, 0.23], [0.33, 0.41], [0, 0.42], [-0.33, 0.42]];

type Seed = { p: Pt; w: number; event: number };

/** The part of `poly` on the near side of the border between two seeds. */
function clip(poly: Pt[], a: Seed, b: Seed): Pt[] {
  const nx = b.p[0] - a.p[0], ny = b.p[1] - a.p[1];
  const k = (b.p[0] ** 2 + b.p[1] ** 2 - a.p[0] ** 2 - a.p[1] ** 2 + a.w - b.w) / 2;
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const dp = p[0] * nx + p[1] * ny - k, dq = q[0] * nx + q[1] * ny - k;
    if (dp <= 0) out.push(p);
    if (dp <= 0 !== dq <= 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

/**
 * One pane broken into loose pieces of every shape. Each event has a seed out around the number;
 * plain seeds lie under the number and, as chips, between the events. A piece is everything nearer
 * to its seed than to any other, with `weights` moving the borders: more to say, more glass. Long
 * borders then get corners, the same ones on both sides, so all pieces fit until they part.
 */
export function shatter(W: number, H: number, num: Box, weights: number[], salt = W < H ? SALT.tall : SALT.wide): Fracture {
  const tall = W < H;
  const rnd = (i: number, k: number) => noise1(i + salt * 13, k + salt * 0.37);
  const mean = weights.reduce((x, y) => x + y, 0) / weights.length;
  const unit = Math.min(W, H);
  const seeds: Seed[] = (tall ? TALL : WIDE).map(([x, y], i) => ({
    p: [(x + (rnd(i, 1) - 0.5) * (tall ? 0.07 : 0.07)) * W, (y + (rnd(i, 2) - 0.5) * (tall ? 0.04 : 0.09)) * H],
    w: (weights[i] - mean) * unit * unit * (tall ? 0.006 : 0.022), event: i,
  }));
  const under = tall ? 9 : 8;
  for (let i = 0; i < under; i++) {
    const t = (i / under) * Math.PI * 2 + rnd(i, 3) * 0.8, r = i % 3 ? 0.42 : 0.14;
    seeds.push({ p: [Math.cos(t) * r * (tall ? W * 0.95 : num.w) * (0.8 + rnd(i, 4) * 0.4), Math.sin(t) * r * num.h * (0.8 + rnd(i, 5) * 0.4)], w: -unit * unit * 0.004, event: -1 });
  }
  // chips, dropped on the borders between neighbours
  for (let i = 0; i < 9; i++) {
    const p = seeds[i].p, q = seeds[(i + 1 + (i % 2)) % 12].p, t = 0.46 + rnd(i, 6) * 0.08;
    seeds.push({ p: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], w: -((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) * (0.17 + rnd(i, 7) * 0.045), event: -1 });
  }
  const w = W / 2 + OVER, h = H / 2 + OVER;
  const rim = ([x, y]: Pt) => Math.abs(Math.abs(x) - w) < 1 || Math.abs(Math.abs(y) - h) < 1;
  const corners = (p: Pt, q: Pt): Pt[] => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < unit * 0.085 || (rim(p) && rim(q))) return [];
    // read every border in one direction, so that both sides bend it alike
    const flip = p[0] - q[0] + (p[1] - q[1]) * 0.013 > 0;
    const [u, v] = flip ? [q, p] : [p, q];
    const n = len > unit * 0.3 ? 2 : 1, seed = (u[0] + v[0]) * 0.011 + (u[1] + v[1]) * 0.017;
    const mid = Array.from({ length: n }, (_, k): Pt => {
      const t = (k + 1) / (n + 1) + Math.sin(seed * 3.1 + k * 2.4) * 0.09, off = Math.sin(seed * 5.7 + k * 3.3) * Math.min(len * 0.13, unit * 0.045);
      return [u[0] + (v[0] - u[0]) * t - ((v[1] - u[1]) / len) * off, u[1] + (v[1] - u[1]) * t + ((v[0] - u[0]) / len) * off];
    });
    return flip ? mid.reverse() : mid;
  };
  const shards: Shard[] = [], splinters: Splinter[] = [];
  seeds.forEach((a, i) => {
    let cell: Pt[] = [[-w, -h], [w, -h], [w, h], [-w, h]];
    seeds.forEach((b, j) => {
      if (j !== i && cell.length) cell = clip(cell, a, b);
    });
    // drop corners that fell together
    cell = cell.filter((p, k) => Math.hypot(p[0] - cell[(k + 1) % cell.length][0], p[1] - cell[(k + 1) % cell.length][1]) > 0.5);
    if (cell.length < 3) return;
    const poly = cell.flatMap((p, k) => [p, ...corners(p, cell[(k + 1) % cell.length])]);
    if (a.event < 0) return splinters.push({ poly, c: centre(poly), by: i % 12 });
    const small = W < 700;
    const box = placeBox(poly, num, W, H, tall ? 0.98 : 1.28, small ? 190 : 430, small ? 6 : 16);
    shards.push({ poly, c: centre(poly), box, art: { ...box, h: box.h * 0.68 } });
  });
  return { shards, splinters, hub: [num.w * 0.06, num.h * 0.04] };
}

/** How much glass an event gets: by the length of its name, more for a workshop, and some luck. */
export function weigh(names: { name: string; kind: string }[]) {
  return names.map((e, i) => Math.pow(e.name.length / 13, 1.5) + (e.kind === "Workshop" ? 0.55 : 0) + (noise1(i, 77) - 0.35) * 0.5);
}

/** Where the number sits, for a given view. */
export function numberBox(W: number, H: number): Box {
  const h = Math.min(H * 0.5, W * (W < H ? 0.44 : 0.62));
  const w = h * 0.86;
  return { x: -w / 2, y: -h / 2, w, h };
}
