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

/** The brochure's summit in dithered pixels. `p`: 0 mountains still low, flag down. 1: flag at the top.
 * `pop`: seconds since the flag got there (negative: not playing); it snaps and paper bursts beside it. */
export function drawMountain(c: CanvasRenderingContext2D, W: number, full: number, p: number, pink: string, pop = -1) {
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
      const up = Math.min(1, Math.max(0, (p - 0.5) / 0.38));
      const s = Math.max(1, Math.round(H / 105));
      const y0 = base - Math.round(9 * s + (pole - 9 * s) * up);
      const snap = pop >= 0 ? Math.round(Math.sin(pop * 16) * Math.exp(-pop * 4) * 5 * s) : 0;
      c.fillStyle = pink;
      if (up > 0) FLAG.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && c.fillRect(top + 1 + i * s, y0 - (i > 2 ? snap : 0) + j * s, s, s)));
    }
  });
  if (pop >= 0) {
    const s = Math.max(1, Math.round(H / 105));
    const x0 = 0.72 * W + 10 * s, y0 = height(RIDGES[0], 0.72, W) * H - H * 0.23;
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * (0.02 + 0.96 * noise1(i, 81)), v = H * (0.2 + 0.42 * noise1(i, 82));
      const drag = (1 - Math.exp(-pop * 3.2)) / 3.2;
      const x = x0 + Math.cos(a) * v * 1.5 * drag * 2 + Math.sin(pop * 7 + i) * s;
      const y = y0 + Math.sin(a) * v * drag * 1.6 + H * 0.085 * pop * pop;
      if (pop > POP * (0.6 + 0.4 * noise1(i, 83))) continue;
      // paper turns as it falls: wide, then edge on
      const flat = Math.sin(pop * 11 + i * 2) > 0;
      c.fillStyle = i % 3 ? pink : "#fff";
      c.fillRect(Math.round(x), Math.round(y), flat ? 2 * s : s, flat ? s : 2 * s);
    }
  }
  // the pink trail that leads up from the left
  c.fillStyle = pink;
  const b = Math.max(4, Math.round(H / 26));
  for (let i = 0; i * (b + 1) < W * 0.24; i++)
    for (let j = 0; j < 5; j++)
      if (noise1(i, j + 70) < (0.35 + rise * 0.5) * Math.pow(0.62, j)) c.fillRect(i * (b + 1), H - (j + 1) * (b + 1), b, b);
  c.restore();
}
