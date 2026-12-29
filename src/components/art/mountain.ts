import { noise1 } from "@/lib/voronoi";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FLAG = [
  "###################", "###################", "#####.####.##.#####", "####.#####.###.###", "###.#####.#####.#",
  "####.###.#####.###", "#####.##.####.#####", "###################", "###################",
];

type Ridge = { pts: [number, number][]; seed: number; depth: number };
const RIDGES: Ridge[] = [
  { seed: 3, depth: 0.5, pts: [[0.28, 1.05], [0.46, 0.62], [0.56, 0.7], [0.72, 0.22], [0.84, 0.52], [0.9, 0.46], [1.02, 0.7]] },
  { seed: 8, depth: 0.32, pts: [[0.1, 1.05], [0.3, 0.6], [0.37, 0.66], [0.43, 0.52], [0.6, 0.86], [0.7, 0.72], [0.86, 1.05]] },
  { seed: 13, depth: 0.2, pts: [[0.36, 1.05], [0.55, 0.84], [0.62, 0.92], [0.78, 0.74], [0.9, 0.9], [1.02, 0.8]] },
];

/** Value noise, so neighbouring streaks differ only a little. */
function smoothNoise(x: number, k: number) {
  const i = Math.floor(x), t = x - i;
  return noise1(i, k) + (noise1(i + 1, k) - noise1(i, k)) * t * t * (3 - 2 * t);
}

function height(r: Ridge, u: number, W: number) {
  const p = r.pts;
  if (u < p[0][0]) return 9;
  let i = 0;
  while (i < p.length - 2 && u > p[i + 1][0]) i++;
  const [a, b] = [p[i], p[i + 1]];
  const t = Math.min(1, (u - a[0]) / (b[0] - a[0]));
  const rough = Math.sin(Math.PI * t) * ((noise1(Math.floor((u * W) / 5), r.seed) - 0.5) * 0.045 + (noise1(Math.floor((u * W) / 13), r.seed + 1) - 0.5) * 0.06);
  return a[1] + (b[1] - a[1]) * t + rough;
}

/** Share of the canvas kept free above the flag. */
const SKY = 0.2;
/** Length of the paper pop, in seconds. */
export const POP = 2.4;

/** The brochure's summit in dithered pixels. `p`: 0 mountains still low, 1 fully risen. */
export function drawMountain(c: CanvasRenderingContext2D, W: number, full: number, p: number, pink: string) {
  c.clearRect(0, 0, W, full);
  // open sky above the flag, so the paper has somewhere to go
  const sky = Math.round(full * SKY), H = full - sky;
  c.save();
  c.translate(0, sky);
  const rise = 1 - Math.pow(1 - Math.min(1, p / 0.7), 3);
  RIDGES.forEach((r, k) => {
    const shift = Math.round((1 - rise) * H * (0.25 + k * 0.16));
    const ys = Array.from({ length: W + 1 }, (_, x) => Math.round(height(r, x / W, W) * H) + shift);
    c.globalCompositeOperation = "destination-out";
    ys.forEach((y, x) => c.fillRect(x, y, 1, H));
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#fff";
    for (let x = 0; x < W; x++) {
      const y = ys[x], slope = ys[Math.min(W, x + 3)] - ys[Math.max(0, x - 3)];
      c.fillRect(x, y, 1, 2 + Math.min(4, Math.abs(ys[x + 1] - y)));
      // snow on the side facing left, thinning out down the slope in streaks
      if (slope >= 0) continue;
      const len = H * r.depth * (0.35 + 0.9 * smoothNoise(x / 9, r.seed + 5));
      for (let d = 2; d < len; d++) {
        const v = 1 - d / len;
        if (v * 15 > BAYER[((y + d) & 3) * 4 + (x & 3)] + 1) c.fillRect(x, y + d, 1, 1);
      }
    }
    if (k === 0) {
      const top = Math.round(0.72 * W), base = Math.round(height(r, 0.72, W) * H) + shift;
      const pole = Math.round(H * 0.24);
      c.fillRect(top, base - pole, 1, pole + 2);
    }
  });
  // the pink trail that leads up from the left
  c.fillStyle = pink;
  const b = Math.max(4, Math.round(H / 26));
  for (let i = 0; i * (b + 1) < W * 0.24; i++)
    for (let j = 0; j < 5; j++)
      if (noise1(i, j + 70) < (0.35 + rise * 0.5) * Math.pow(0.62, j)) c.fillRect(i * (b + 1), H - (j + 1) * (b + 1), b, b);
  c.restore();
}

/**
 * The flag, on its own sharp canvas over the mountains. `up`: 0 down, 1 at the top. `time` drives the
 * cloth: waves run from the pole to the free end and grow on the way. `pop`: seconds since it got to
 * the top (negative: not playing); it snaps and paper bursts beside it.
 */
export function drawFlag(c: CanvasRenderingContext2D, W: number, full: number, up: number, time: number, pop: number, pink: string, pxs: number) {
  c.clearRect(0, 0, W, full);
  if (up <= 0) return;
  const sky = Math.round(full * SKY), H = full - sky;
  const x0 = Math.round(0.72 * W) + pxs, base = sky + height(RIDGES[0], 0.72, Math.round(W / pxs)) * H, pole = H * 0.24;
  const s = Math.max(2, H / 74), cols = FLAG[0].length, rows = FLAG.length;
  const y0 = base - rows * s - (pole - rows * s) * up;
  const snap = pop >= 0 ? Math.exp(-pop * 2.4) * 2.2 : 0;
  const at = (u: number) => {
    const grow = Math.pow(u, 0.8);
    return {
      y: (Math.sin(u * 7.4 - time * 4.6) * 0.95 + Math.sin(u * 12.5 - time * 7.1 + 1) * 0.32) * s * grow * (1 + snap) + u * u * s * 0.9,
      slope: Math.cos(u * 7.4 - time * 4.6) * grow,
    };
  };
  // drawn in thin upright strips, so the cloth bends smoothly; the light follows its slope
  const strip = Math.max(1, pxs / 3), len = cols * s * 0.95;
  for (let x = 0; x < len; x += strip) {
    const u = x / len, col = Math.min(cols - 1, Math.floor(u * cols)), w = at(u);
    const ragged = FLAG.map((r) => r[col] ?? " ");
    const shade = w.slope > 0 ? `rgb(6 5 7 / ${(w.slope * 0.34).toFixed(3)})` : `rgb(255 255 255 / ${(-w.slope * 0.24).toFixed(3)})`;
    let j = 0;
    while (j < rows) {
      const ch = ragged[j];
      let n = j + 1;
      while (n < rows && ragged[n] === ch) n++;
      if (ch !== " ") {
        c.fillStyle = ch === "#" ? pink : "#060507";
        c.fillRect(x0 + x, y0 + w.y + j * s, strip + 0.5, (n - j) * s + 0.5);
        c.fillStyle = shade;
        c.fillRect(x0 + x, y0 + w.y + j * s, strip + 0.5, (n - j) * s + 0.5);
      }
      j = n;
    }
  }
  if (pop < 0) return;
  for (let i = 0; i < 46; i++) {
    if (pop > POP * (0.6 + 0.4 * noise1(i, 83))) continue;
    const a = -Math.PI * (0.02 + 0.96 * noise1(i, 81)), v = H * (0.2 + 0.42 * noise1(i, 82));
    const drag = (1 - Math.exp(-pop * 3.2)) / 3.2, q = s * 0.8;
    const x = x0 + 10 * s + Math.cos(a) * v * 3 * drag + Math.sin(pop * 7 + i) * q;
    const y = y0 + Math.sin(a) * v * drag * 1.6 + H * 0.085 * pop * pop;
    // paper turns as it falls: wide, then edge on
    const flat = Math.sin(pop * 11 + i * 2) > 0;
    c.fillStyle = i % 3 ? pink : "#fff";
    c.fillRect(x, y, flat ? 2 * q : q, flat ? q : 2 * q);
  }
}
