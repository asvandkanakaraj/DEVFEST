/*
 * One line drawing per event, on a 200 x 130 board. Single line weight, single colour, square pixels
 * for the solid parts. Drawn with canvas so the glass texture, the cards and the event pages share them.
 */
import { noise1 } from "@/lib/voronoi";

type C = CanvasRenderingContext2D;
type P = [number, number];

const line = (c: C, pts: P[], close = false) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  c.stroke();
};
const box = (c: C, x: number, y: number, w: number, h: number) => c.strokeRect(x, y, w, h);
const dot = (c: C, x: number, y: number, r: number, fill = false) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) c.fill();
  else c.stroke();
};
/** A sprite: rows of characters, "#" is a filled pixel. */
const sprite = (c: C, rows: string[], x: number, y: number, s: number) =>
  rows.forEach((r, j) => [...r].forEach((ch, i) => ch === "#" && c.fillRect(x + i * s, y + j * s, s * 0.86, s * 0.86)));

function maze(c: C) {
  const iso = (x: number, y: number, z = 0): P => [100 + (x - y) * 11, 12 + (x + y) * 6.2 - z];
  const walls: [number, number, number, number][] = [
    [0, 0, 8, 0], [0, 0, 0, 8], [8, 0, 8, 7], [1, 8, 8, 8], [2, 0, 2, 3], [2, 3, 4, 3], [4, 1, 4, 3], [6, 0, 6, 4],
    [0, 5, 3, 5], [3, 5, 3, 7], [5, 5, 8, 5], [5, 5, 5, 8], [4, 1, 5, 1],
  ];
  walls.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([a, b, d, e]) => {
    const q = [iso(a, b), iso(d, e), iso(d, e, 12), iso(a, b, 12)];
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
    c.restore();
    line(c, q, true);
  });
  const [x, y] = iso(7, 6);
  c.fillRect(x - 5, y - 9, 10, 10);
}
function brand(c: C) {
  c.beginPath();
  c.moveTo(18, 108);
  c.bezierCurveTo(50, 10, 96, 10, 112, 70);
  c.stroke();
  line(c, [[18, 108], [44, 20]]);
  line(c, [[112, 70], [90, 12]]);
  [[18, 108], [112, 70]].forEach(([x, y]) => c.fillRect(x - 5, y - 5, 10, 10));
  [[44, 20], [90, 12]].forEach(([x, y]) => dot(c, x, y, 4.5));
  line(c, [[112, 70], [146, 82], [164, 106], [150, 120], [124, 104]], true);
  line(c, [[112, 70], [138, 95]]);
  dot(c, 142, 99, 5);
  line(c, [[164, 106], [174, 100], [188, 116], [160, 128], [150, 120]]);
}
function motion(c: C) {
  const h = [26, 58, 40, 88, 50, 72, 100];
  h.forEach((v, i) => {
    const x = 20 + i * 24;
    if (i === 3) c.fillRect(x, 118 - v, 16, v);
    else box(c, x, 118 - v, 16, v);
  });
  line(c, [[10, 122], [190, 122]]);
  c.beginPath();
  c.moveTo(100, 24);
  c.bezierCurveTo(108, 4, 136, 4, 148, 36);
  c.stroke();
  line(c, [[139, 30], [148, 38], [155, 27]]);
}
function bug(c: C) {
  sprite(c, ["...#...#...", "....#.#....", "#..#####..#", ".#.#.#.#.#.", "..#######..", "###..#..###", "..#######..", ".#.##.##.#.", "#..#####..#", ".....#....."], 61, 20, 7);
  line(c, [[0, 30], [26, 30], [36, 40], [50, 40]]);
  line(c, [[0, 100], [30, 100], [44, 86], [54, 86]]);
  line(c, [[200, 24], [172, 24], [158, 38], [148, 38]]);
  line(c, [[200, 96], [168, 96], [160, 88], [146, 88]]);
  line(c, [[100, 130], [100, 98]]);
  [[52, 40], [56, 86], [146, 38], [144, 88]].forEach(([x, y]) => dot(c, x, y, 3.5));
}
function failure(c: C) {
  [12, 48, 84].forEach((y, j) => {
    const o = j === 1 ? 12 : 0;
    box(c, 34 + o, y, 132, 28);
    [0, 1, 2].forEach((i) => (j === 1 ? c.fillRect(44 + o + i * 13, y + 10, 8, 8) : box(c, 44 + o + i * 13, y + 10, 8, 8)));
    line(c, [[96 + o, y + 14], [154 + o, y + 14]]);
  });
  line(c, [[6, 62], [24, 62], [30, 44], [38, 82], [44, 62]]);
  [[186, 54], [184, 66], [22, 96], [180, 20]].forEach(([x, y]) => c.fillRect(x, y, 7, 7));
  line(c, [[100, 112], [100, 124]]);
  line(c, [[60, 124], [140, 124]]);
}
function design(c: C) {
  dot(c, 72, 54, 42);
  box(c, 80, 40, 78, 78);
  line(c, [[118, 10], [186, 118], [50, 118]], true);
  line(c, [[8, 54], [192, 54]]);
  line(c, [[72, 4], [72, 124]]);
  [[80, 40], [158, 40], [80, 118], [158, 118]].forEach(([x, y]) => c.fillRect(x - 4, y - 4, 8, 8));
}
function frontend(c: C) {
  const win = (x: number, y: number) => {
    c.clearRect(x, y, 98, 74);
    box(c, x, y, 98, 74);
    line(c, [[x, y + 14], [x + 98, y + 14]]);
    [7, 16, 25].forEach((k) => c.fillRect(x + k - 2, y + 5, 4.5, 4.5));
  };
  win(10, 8);
  line(c, [[40, 36], [26, 50], [40, 64]]);
  win(92, 48);
  line(c, [[122, 76], [106, 92], [122, 108]]);
  line(c, [[158, 76], [174, 92], [158, 108]]);
  line(c, [[147, 74], [133, 110]]);
  line(c, [[140, 36], [160, 16]]);
  line(c, [[156, 40], [178, 30]]);
  line(c, [[126, 32], [132, 8]]);
}
function snake(c: C) {
  for (let i = 0; i <= 5; i++) line(c, [[40 + i * 24, 5], [40 + i * 24, 125]]);
  for (let i = 0; i <= 5; i++) line(c, [[40, 5 + i * 24], [160, 5 + i * 24]]);
  const path: P[] = [[4, 0], [3, 0], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 4], [0, 4]];
  path.forEach(([x, y]) => c.fillRect(44 + x * 24, 9 + y * 24, 16, 16));
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.fillRect(150, 13, 4, 4);
  c.restore();
  line(c, [[48, 78], [80, 8]]);
  line(c, [[60, 84], [92, 14]]);
  for (let i = 1; i < 6; i++) line(c, [[48 + i * 5.4, 78 - i * 11.8], [60 + i * 5.4, 84 - i * 11.8]]);
}
function startup(c: C) {
  line(c, [[50, 78], [100, 96], [150, 78], [150, 112], [100, 129], [50, 112]], true);
  line(c, [[100, 96], [100, 129]]);
  line(c, [[50, 78], [32, 64], [82, 74]]);
  line(c, [[150, 78], [168, 64], [118, 74]]);
  line(c, [[84, 72], [84, 34], [100, 6], [116, 34], [116, 72]]);
  line(c, [[84, 48], [70, 66], [84, 66]]);
  line(c, [[116, 48], [130, 66], [116, 66]]);
  dot(c, 100, 38, 7);
  [[90, 76], [100, 80], [110, 76]].forEach(([x, y]) => c.fillRect(x - 3, y, 6, 6));
  [[30, 24], [160, 14], [172, 40], [46, 44]].forEach(([x, y]) => c.fillRect(x, y, 5, 5));
}
function casefile(c: C) {
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(82, 62, 7 + i * 8, 9 + i * 9, -0.2, Math.PI * (0.92 - i * 0.04), Math.PI * (2.1 + (i % 2) * 0.35));
    c.stroke();
  }
  line(c, [[76, 66], [82, 92]]);
  dot(c, 126, 68, 32);
  line(c, [[150, 92], [186, 126]]);
  line(c, [[156, 87], [191, 120]]);
  line(c, [[112, 54], [140, 82]]);
  line(c, [[140, 54], [112, 82]]);
}
function hacking(c: C) {
  box(c, 24, 8, 152, 114);
  line(c, [[24, 24], [176, 24]]);
  sprite(c, ["..#####..", ".##...##.", ".#.....#.", ".#.....#.", "#########", "####.####", "###...###", "####.####", "####.####", "#########"], 73, 38, 6.4);
  line(c, [[36, 40], [44, 46], [36, 52]]);
  line(c, [[50, 53], [60, 53]]);
  [62, 74, 86].forEach((y, i) => line(c, [[36, y], [52 + i * 4, y]]));
  [44, 56, 68, 80].forEach((y, i) => line(c, [[142 + (i % 2) * 6, y], [164, y]]));
}
function agent(c: C) {
  box(c, 62, 34, 76, 58);
  line(c, [[100, 34], [100, 18]]);
  c.fillRect(95, 8, 10, 10);
  c.fillRect(78, 52, 13, 13);
  c.fillRect(109, 52, 13, 13);
  line(c, [[82, 78], [118, 78]]);
  [[22, 26], [18, 100], [178, 26], [182, 100]].forEach(([x, y]) => {
    dot(c, x, y, 9);
    line(c, [[x + (x < 100 ? 9 : -9), y], [x < 100 ? 44 : 156, y], [x < 100 ? 62 : 138, y < 60 ? 50 : 76]]);
  });
  line(c, [[78, 92], [78, 108], [122, 108], [122, 92]]);
  line(c, [[100, 108], [100, 126]]);
}

const ART = [maze, brand, motion, bug, failure, design, frontend, snake, startup, casefile, hacking, agent];

/** Draws event `i` fitted into a box. `weight` is the line weight in px of the target canvas. */
export function drawEventArt(c: C, i: number, x: number, y: number, w: number, h: number, weight: number, color = "#fff") {
  const s = Math.min(w / 200, h / 130);
  // its own layer, so the erasing some drawings do cannot touch the rest of the canvas
  const k = c.getTransform().a || 1;
  const layer = document.createElement("canvas");
  layer.width = Math.max(1, Math.ceil(208 * s * k));
  layer.height = Math.max(1, Math.ceil(138 * s * k));
  const l = layer.getContext("2d")!;
  l.setTransform(s * k, 0, 0, s * k, 4 * s * k, 4 * s * k);
  l.lineWidth = weight / s;
  l.lineJoin = "miter";
  l.strokeStyle = l.fillStyle = color;
  ART[i](l);
  c.drawImage(layer, x + (w - 208 * s) / 2, y + (h - 138 * s) / 2, 208 * s, 138 * s);
}

/**
 * Draws event `i` to fill its own canvas, part of the way: `upTo` (0 to 1) draws the lines that far;
 * `run` draws only a short dash that has travelled so many units along every line.
 */
export function traceEventArt(c: C, i: number, weight: number, color: string, { upTo = 1, run }: { upTo?: number; run?: number }) {
  const { width: w, height: h } = c.canvas, s = Math.min(w / 208, h / 138);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.setTransform(s, 0, 0, s, (w - 200 * s) / 2, (h - 130 * s) / 2);
  c.lineWidth = weight / s;
  c.strokeStyle = c.fillStyle = color;
  const dash = run !== undefined ? [9, 260] : upTo < 1 ? [upTo * 330, 999] : [];
  c.setLineDash(dash);
  c.lineDashOffset = run === undefined ? 0 : -(run % 269);
  // the solid pixels arrive one after another
  const own = c.fillRect;
  let n = 0;
  c.fillRect = (x, y, a, b) => {
    if (run === undefined && noise1(n++, 7) <= upTo) own.call(c, x, y, a, b);
  };
  ART[i](c);
  c.fillRect = own;
}
