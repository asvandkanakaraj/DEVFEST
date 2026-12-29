import type { Box } from "./voronoi";

const FAR = 1e12;

/** One pass of the exact Euclidean distance transform (Felzenszwalb & Huttenlocher). */
function pass(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
    } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

function edt(g: Float64Array, w: number, h: number) {
  const m = Math.max(w, h);
  const f = new Float64Array(m), d = new Float64Array(m), z = new Float64Array(m + 1);
  const v = new Int32Array(m);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    pass(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    pass(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = d[x];
  }
}

/** How a run of digits sits when it fills the number's box: font size, baseline and each digit's x. */
export function setDigits(text: string, font: string, num: Box, size?: number) {
  const x = document.createElement("canvas").getContext("2d")!;
  x.font = `400px ${font}`;
  const m = x.measureText(text);
  const s = size ? size / 400 : Math.min(num.w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), num.h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  const x0 = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  return {
    size: 400 * s,
    baseline: ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * s,
    x: [...text].map((_, i) => (x0 + x.measureText(text.slice(0, i)).width) * s),
    width: [...text].map((c) => x.measureText(c).width * s),
  };
}

/**
 * The number as a texture: R = signed distance to its outline in CSS px (negative inside),
 * G = antialiased coverage. `half` is half the size the texture covers, in CSS px.
 */
export function digitField(text: string, font: string, num: Box, dpr: number) {
  const pad = 70;
  const half: [number, number] = [num.w / 2 + pad, num.h / 2 + pad];
  const k = Math.min(dpr, 1.5);
  const w = Math.round(half[0] * 2 * k), h = Math.round(half[1] * 2 * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.font = `400px ${font}`;
  const m = x.measureText(text);
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const s = Math.min((num.w * k) / gw, (num.h * k) / gh);
  x.setTransform(s, 0, 0, s, w / 2, h / 2);
  x.fillText(text, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const px = x.getImageData(0, 0, w, h).data;
  const out = new Float64Array(w * h), inn = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const on = px[i * 4 + 3] > 127;
    out[i] = on ? 0 : FAR;
    inn[i] = on ? FAR : 0;
  }
  edt(out, w, h);
  edt(inn, w, h);
  const data = new Float32Array(w * h * 2);
  for (let i = 0; i < w * h; i++) {
    data[i * 2] = (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / k;
    data[i * 2 + 1] = px[i * 4 + 3] / 255;
  }
  return { data, w, h, half };
}
