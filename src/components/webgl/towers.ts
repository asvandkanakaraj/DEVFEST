import * as THREE from "three";
import { noise1 } from "@/lib/voronoi";

/** Height of one storey. */
export const STOREY = 0.46;

/** What a surface is made of. Facades carry their style on top: FACADE + style. */
export const MAT = { stone: 0, slab: 1, rail: 2, neon: 3, beacon: 4, ground: 5, inside: 6, facade: 10 };

/*
 * Styles. 0 curtain wall, 1 balconies all the way round, 2 the same with a wave in them,
 * 3 art deco hotel, 4 stucco with stacks of balconies, 5 glass between white fins
 */
type Rgb = [number, number, number];
const WHITE: Rgb = [0.92, 0.91, 0.88], CREAM: Rgb = [0.9, 0.82, 0.69], PEACH: Rgb = [0.93, 0.68, 0.52], BLUSH: Rgb = [0.92, 0.62, 0.62];
const AQUA: Rgb = [0.5, 0.78, 0.76], SAND: Rgb = [0.78, 0.69, 0.57], STEEL: Rgb = [0.42, 0.47, 0.52], BUTTER: Rgb = [0.94, 0.84, 0.58];

type Plan = {
  x: number; z: number; w: number; d: number; h: number; style: number; paint: Rgb;
  /** Corner radius. */ r?: number;
  /** Set-back upper parts. */ steps?: number;
  /** Turn over the full height, and width left at the top. */ twist?: number; taper?: number;
  spire?: boolean; neon?: 0 | 1 | 2;
};
const PLAN: Plan[] = [
  // the near shore, under the text; the bay and its bridge open up beside it
  { x: -46, z: -8, w: 5, d: 4, h: 6.9, style: 4, paint: WHITE },
  { x: -40, z: -4, w: 5, d: 4, h: 4.6, style: 3, paint: AQUA, neon: 1 },
  { x: -35, z: -9, w: 4, d: 4, h: 6.9, style: 1, paint: WHITE, r: 1.2 },
  { x: -30.5, z: -3, w: 4, d: 4, h: 4.6, style: 3, paint: PEACH, neon: 2 },
  { x: -26, z: -8, w: 4, d: 4, h: 5.75, style: 4, paint: CREAM },
  { x: -22, z: -3, w: 4, d: 4, h: 3.5, style: 3, paint: BLUSH, neon: 1 },
  // the climb
  { x: -3, z: -8, w: 4, d: 4, h: 10.4, style: 3, paint: BUTTER, steps: 2, neon: 2 },
  { x: 2, z: -3, w: 4.4, d: 4, h: 8, style: 3, paint: BLUSH, steps: 1, neon: 1 },
  { x: 6, z: -10, w: 4, d: 4, h: 15, style: 0, paint: STEEL },
  { x: 9.5, z: -4, w: 5, d: 4, h: 13.4, style: 4, paint: PEACH, steps: 1 },
  // downtown
  { x: 14, z: -11, w: 5, d: 5, h: 24.5, style: 5, paint: WHITE, steps: 1, spire: true },
  { x: 15, z: 0, w: 4.4, d: 4, h: 9.2, style: 3, paint: AQUA, steps: 1, neon: 2 },
  { x: 20, z: -5, w: 5, d: 4.4, h: 19.4, style: 2, paint: WHITE, r: 1.7 },
  { x: 21, z: -15, w: 6, d: 4.4, h: 29.5, style: 0, paint: STEEL, r: 0.7, taper: 0.8 },
  { x: 25, z: 1, w: 5, d: 4, h: 11.5, style: 1, paint: CREAM, r: 0.9 },
  { x: 26, z: -10, w: 5, d: 5, h: 26, style: 1, paint: WHITE, r: 2.5 },
  { x: 31, z: -4, w: 5, d: 4, h: 20.7, style: 4, paint: BLUSH, steps: 1, spire: true },
  { x: 33, z: -14, w: 5, d: 4.6, h: 31, style: 5, paint: SAND, r: 1.2, spire: true, neon: 1 },
  { x: 37, z: 0, w: 5, d: 4, h: 13.8, style: 2, paint: WHITE, r: 1.4 },
  { x: 39, z: -9, w: 5, d: 5, h: 25.3, style: 0, paint: STEEL, r: 0.5, twist: 0.7 },
  { x: 45, z: -4, w: 5, d: 4, h: 18.4, style: 4, paint: CREAM, steps: 1 },
  // further back, to close the gaps
  { x: 11.5, z: -20, w: 4.4, d: 4, h: 18, style: 1, paint: SAND, r: 0.8 },
  { x: 28.5, z: -21, w: 5, d: 4, h: 24, style: 4, paint: SAND },
  { x: 45, z: -18, w: 5.4, d: 5, h: 29, style: 5, paint: WHITE, r: 2 },
];

/** Width of a window bay in each style. */
const BAY = [0.34, 0.62, 0.62, 0.82, 0.7, 0.5];

/** One point of a floor plan. `s`: metres round the edge. */
type Pt = { x: number; z: number; nx: number; nz: number; s: number };
/** One stretch of wall; `u` counts window bays, whole numbers at the corners. */
type Seg = { a: Pt; b: Pt; u0: number; u1: number; side: boolean };

/** A rounded rectangle, cut into stretches of about a metre. */
function outline(w: number, d: number, r: number, bay: number): Seg[] {
  r = Math.min(r, w / 2 - 0.01, d / 2 - 0.01);
  const segs: Seg[] = [];
  let u = 0, s = 0;
  const walk = (len: number, n: number, side: boolean, at: (t: number) => Omit<Pt, "s">) => {
    const cells = Math.round(len / bay);
    for (let i = 0; i < n; i++) {
      const t = i / n, e = (i + 1) / n;
      segs.push({ a: { ...at(t), s: s + len * t }, b: { ...at(e), s: s + len * e }, u0: u + cells * t, u1: u + cells * e, side });
    }
    u += cells;
    s += len;
  };
  // back, left, front, right; each side is followed by the corner after it
  ([[0, -1, w, d], [-1, 0, d, w], [0, 1, w, d], [1, 0, d, w]] as const).forEach(([nx, nz, len, deep]) => {
    const tx = nz, tz = -nx, L = len - 2 * r;
    const n = Math.max(1, Math.round(L / (Math.max(1, Math.round(1 / bay)) * bay)));
    walk(L, n, true, (t) => ({ x: nx * deep / 2 + tx * (t - 0.5) * L, z: nz * deep / 2 + tz * (t - 0.5) * L, nx, nz }));
    const cx = nx * (deep / 2 - r) + tx * L / 2, cz = nz * (deep / 2 - r) + tz * L / 2;
    walk(r * Math.PI / 2, Math.max(1, Math.ceil(r / 0.3)), false, (t) => {
      const g = (t * Math.PI) / 2, x = nx * Math.cos(g) + tx * Math.sin(g), z = nz * Math.cos(g) + tz * Math.sin(g);
      return { x: cx + x * r, z: cz + z * r, nx: x, nz: z };
    });
  });
  return segs;
}

export type Tower = { x: number; z: number; H: number; half: number; solid: THREE.Mesh; t: number; pending: boolean };

type V3 = [number, number, number];

/** The whole city as one mesh made of pieces; `aPos` is the middle of a piece, `position` runs from there. */
export function buildCity() {
  // room for every corner; what is not used is cut off at the end
  const ROOM = 420000;
  const pos = new Float32Array(ROOM * 3), nor = new Float32Array(ROOM * 3), mid = new Float32Array(ROOM * 3), info = new Float32Array(ROOM * 3), uv = new Float32Array(ROOM * 2);
  const tint = new Uint8Array(ROOM * 4), idx = new Uint32Array(ROOM * 1.5);
  let count = 0, tris = 0, seed = 0;
  let piece = 0, tower = -1, paint: Rgb = SAND, c: V3 = [0, 0, 0];
  const begin = (x: number, y: number, z: number) => {
    c = [x, y, z];
    seed = noise1(++piece, 61);
  };
  const quad = (mat: number, p: [V3, V3, V3, V3], n: V3 | [V3, V3, V3, V3], t: [number, number, number, number] = [0, 0, 0, 0]) => {
    const at = count, each = Array.isArray(n[0]) ? (n as V3[]) : null;
    if (count + 4 > ROOM) throw new Error("The city needs more room");
    for (let i = 0; i < 4; i++, count++) {
      const m = each ? each[i] : (n as V3), a = count * 3;
      for (let k = 0; k < 3; k++) {
        pos[a + k] = p[i][k] - c[k];
        nor[a + k] = m[k];
        mid[a + k] = c[k];
        tint[count * 4 + k] = paint[k] * 255;
      }
      info[a] = seed;
      info[a + 1] = mat;
      info[a + 2] = tower;
      uv[count * 2] = i === 0 || i === 3 ? t[0] : t[1];
      uv[count * 2 + 1] = i < 2 ? t[2] : t[3];
    }
    idx.set([at, at + 1, at + 2, at, at + 2, at + 3], tris);
    tris += 6;
  };
  const box = (mat: number, x: number, y: number, z: number, w: number, h: number, d: number, top = 1) => {
    begin(x, y, z);
    const X = w / 2, Y = h / 2, Z = d / 2, U = X * top, W = Z * top;
    const p = (a: number, b: number, e: number): V3 => [x + a, y + b, z + e];
    quad(mat, [p(-X, -Y, Z), p(X, -Y, Z), p(U, Y, W), p(-U, Y, W)], [0, 0, 1], [0, w, 0, h]);
    quad(mat, [p(X, -Y, -Z), p(-X, -Y, -Z), p(-U, Y, -W), p(U, Y, -W)], [0, 0, -1], [0, w, 0, h]);
    quad(mat, [p(X, -Y, Z), p(X, -Y, -Z), p(U, Y, -W), p(U, Y, W)], [1, 0, 0], [0, d, 0, h]);
    quad(mat, [p(-X, -Y, -Z), p(-X, -Y, Z), p(-U, Y, W), p(-U, Y, -W)], [-1, 0, 0], [0, d, 0, h]);
    quad(mat, [p(-U, Y, W), p(U, Y, W), p(U, Y, -W), p(-U, Y, -W)], [0, 1, 0], [0, w, 0, d]);
  };

  // two quays with open water between them
  box(MAT.ground, -70, -0.6, -8, 101, 1.2, 28);
  box(MAT.ground, 66, -0.6, -8, 144, 1.2, 28);

  const hidden = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const towers = PLAN.map((P, i): Tower => {
    tower = i;
    paint = P.paint;
    const solid: number[] = [];
    const tier = (w: number, d: number, y0: number, h: number, style: number) => {
      const r = Math.min(P.r ?? 0.1, w * 0.5);
      const segs = outline(w, d, r, BAY[style]);
      const floors = Math.max(1, Math.round(h / STOREY)), S = h / floors, BAND = 2;
      // where a point of the plan is at height y, `out` metres off the wall
      const put = (p: Pt, y: number, out = 0): V3 => {
        const k = Math.min(1, y / P.h), g = (P.twist ?? 0) * k, m = 1 - (1 - (P.taper ?? 1)) * k * k;
        const x = p.x * m + p.nx * out, z = p.z * m + p.nz * out;
        return [P.x + x * Math.cos(g) + z * Math.sin(g), y, P.z - x * Math.sin(g) + z * Math.cos(g)];
      };
      const face = (p: Pt, y: number): V3 => {
        const g = (P.twist ?? 0) * Math.min(1, y / P.h);
        return [p.nx * Math.cos(g) + p.nz * Math.sin(g), 0, -p.nx * Math.sin(g) + p.nz * Math.cos(g)];
      };
      const reach = (p: Pt, y: number) =>
        style === 2 ? 0.42 + 0.3 * Math.sin(p.s * 1.15 + y * 0.36) + 0.08 * Math.sin(p.s * 2.4 - y * 0.8) : style === 3 ? 0.13 : style === 4 ? 0.34 : 0.32;
      // which stretches have a balcony or a ledge
      const ledge = segs.map((g, k) => (style === 1 || style === 2 || style === 3 ? true : style === 4 ? g.side && k % 3 !== 1 : false));

      for (let f = 0; f < floors; f += BAND) {
        const n = Math.min(BAND, floors - f), a = y0 + f * S, b = a + n * S;
        segs.forEach((g, k) => {
          const nz = (g.a.nz + g.b.nz) / 2, back = nz < -0.45;
          const A = put(g.a, a), B = put(g.b, a), C = put(g.b, b), D = put(g.a, b);
          begin((A[0] + C[0]) / 2, (a + b) / 2, (A[2] + C[2]) / 2);
          const na = face(g.a, a), nb = face(g.b, a), v = a / STOREY;
          quad(MAT.facade + style, [A, B, C, D], [na, nb, nb, na], [g.u0, g.u1, v, v + (n * S) / STOREY]);
          solid.push(...A, ...B, ...C, ...A, ...C, ...D);
          if (back) return;
          if (ledge[k]) {
            for (let q = 0; q < n; q++) {
              const y = a + q * S;
              if (y < 0.5) continue;
              const ra = reach(g.a, y), rb = reach(g.b, y), T = 0.075, w0 = Math.floor(y / STOREY + 0.5) - 0.5;
              const ia = put(g.a, y), ib = put(g.b, y), oa = put(g.a, y, ra), ob = put(g.b, y, rb);
              const up = (p: V3, h2: number): V3 => [p[0], p[1] + h2, p[2]];
              const t: [number, number, number, number] = [g.u0, g.u1, w0, w0];
              quad(MAT.slab, [up(oa, -T), up(ob, -T), ob, oa], [na, nb, nb, na], t);
              quad(MAT.slab, [up(ia, -T), up(ib, -T), up(ob, -T), up(oa, -T)], [0, -1, 0], t);
              quad(MAT.slab, [oa, ob, ib, ia], [0, 1, 0], t);
              if (style !== 3) quad(MAT.rail, [oa, ob, up(ob, 0.19), up(oa, 0.19)], [na, nb, nb, na], [g.a.s, g.b.s, 0, 1]);
              // close the open ends
              if (!ledge[(k + segs.length - 1) % segs.length]) quad(MAT.slab, [up(ia, -T), up(oa, -T), up(oa, 0.19), up(ia, 0.19)], [-(ob[0] - oa[0]), 0, -(ob[2] - oa[2])], t);
              if (!ledge[(k + 1) % segs.length]) quad(MAT.slab, [up(ob, -T), up(ib, -T), up(ib, 0.19), up(ob, 0.19)], [ob[0] - oa[0], 0, ob[2] - oa[2]], t);
            }
          }
          // white fins between the glass; on the hotels, three in the middle of the front
          const fin = style === 5 || (style === 3 && g.side && nz > 0.9 && Math.abs(g.a.x) < 0.75);
          if (fin) {
            const o = style === 5 ? 0.16 : 0.24, W = style === 5 ? 0.045 : 0.09;
            const tx = (B[0] - A[0]) / Math.hypot(B[0] - A[0], B[2] - A[2]) * W, tz = (B[2] - A[2]) / Math.hypot(B[0] - A[0], B[2] - A[2]) * W;
            const lo = put(g.a, a, o), hi = put(g.a, b, o);
            const L = (p: V3, m: number): V3 => [p[0] + tx * m, p[1], p[2] + tz * m];
            quad(MAT.stone, [L(lo, -1), L(lo, 1), L(hi, 1), L(hi, -1)], na);
            quad(MAT.stone, [L(A, -1), L(lo, -1), L(hi, -1), L(D, -1)], [-tx / W, 0, -tz / W]);
            quad(MAT.stone, [L(lo, 1), L(A, 1), L(D, 1), L(hi, 1)], [tx / W, 0, tz / W]);
          }
        });
        // the floors inside, seen only when it comes down
        if (f % 6 === 0 && f > 0) lid(a, MAT.inside, 0);
      }
      function lid(y: number, mat: number, out: number) {
        const m = put({ x: 0, z: 0, nx: 0, nz: 0, s: 0 }, y);
        segs.forEach((g) => {
          const A = put(g.a, y, out), B = put(g.b, y, out);
          begin((A[0] + B[0] + m[0]) / 3, y, (A[2] + B[2] + m[2]) / 3);
          quad(mat, [A, B, m, m], [0, 1, 0]);
          if (mat === MAT.stone) solid.push(...A, ...B, ...m);
        });
      }
      // parapet and roof
      const top = y0 + h, rim = style === 3 ? 0.34 : 0.42, o = style === 1 || style === 2 ? 0.3 : 0.07;
      segs.forEach((g) => {
        const A = put(g.a, top, o), B = put(g.b, top, o), na = face(g.a, top), nb = face(g.b, top);
        const C: V3 = [B[0], top + rim, B[2]], D: V3 = [A[0], top + rim, A[2]];
        begin((A[0] + B[0]) / 2, top + rim / 2, (A[2] + B[2]) / 2);
        quad(MAT.stone, [A, B, C, D], [na, nb, nb, na]);
        const e = (p: V3, m: number, y: number, nn: V3): V3 => [p[0] + nn[0] * m, y, p[2] + nn[2] * m];
        if (P.neon) {
          const y = top + rim * 0.62;
          paint = P.neon === 1 ? [1, 0.12, 0.5] : [0.1, 0.85, 0.95];
          quad(MAT.neon, [e(A, 0.05, y - 0.05, na), e(B, 0.05, y - 0.05, nb), e(B, 0.05, y + 0.05, nb), e(A, 0.05, y + 0.05, na)], [na, nb, nb, na]);
          paint = P.paint;
        }
      });
      lid(top + rim * 0.5, MAT.stone, o);
      return top + rim * 0.5;
    };

    const steps = P.steps ?? 0, deco = P.style === 3;
    let top = tier(P.w, P.d, 0, P.h, P.style), w = P.w, d = P.d;
    for (let k = 0; k < steps; k++) {
      w -= deco ? 1.3 : 1.5;
      d -= deco ? 1.1 : 1.3;
      top = tier(w, d, top, (deco ? 3 : 4) * STOREY, P.style);
    }
    // plant room, lift head, ducts
    const m = 1 - (1 - (P.taper ?? 1));
    w *= m;
    d *= m;
    paint = [P.paint[0] * 0.8, P.paint[1] * 0.8, P.paint[2] * 0.8];
    box(MAT.stone, P.x + w * 0.08, top + 0.4, P.z - d * 0.05, w * 0.42, 0.8, d * 0.42);
    box(MAT.stone, P.x - w * 0.26, top + 0.2, P.z + d * 0.1, w * 0.16, 0.4, d * 0.2);
    let H = top + 0.8;
    if (P.spire) {
      for (let k = 0; k < 4; k++) box(MAT.stone, P.x + w * 0.08, H + 0.55 + k * 1.1, P.z, 0.2 - k * 0.042, 1.1, 0.2 - k * 0.042, 0.8);
      H += 4.4;
    }
    if (P.h > 17) box(MAT.beacon, P.x + w * 0.08, H + 0.07, P.z, 0.16, 0.16, 0.16);

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(solid, 3));
    g.computeBoundingSphere();
    return { x: P.x, z: P.z, H, half: P.w / 2, solid: new THREE.Mesh(g, hidden), t: -1, pending: false };
  });

  const g = new THREE.BufferGeometry();
  const give = (name: string, a: Float32Array, n: number) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, count * n), n));
  give("position", pos, 3);
  give("normal", nor, 3);
  give("aPos", mid, 3);
  give("aInfo", info, 3);
  give("aUv", uv, 2);
  g.setAttribute("aTint", new THREE.BufferAttribute(tint.slice(0, count * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(idx.slice(0, tris), 1));
  return { geometry: g, towers };
}

/*
 * Early evening light, worked out in linear light and graded at the end: the last pink of the sun from
 * the left, blue from the sky, warm lamps from the street. The glass mirrors a sunset the page never shows.
 */
export const cityFrag = /* glsl */ `
precision highp float;
uniform vec3 uInk;
uniform float uTime;
varying vec3 vN, vW, vAt, vTint;
varying vec2 vUv2;
varying float vMat, vHeap, vTower;
float h2(vec2 p) { p = fract(p * vec2(127.31, 311.73)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y);
}
/* a repeating stripe from a to b, averaged over the width of a pixel so that it never shimmers */
float area(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0., b - a); }
float stripe(float x, float a, float b, float w) { w = max(w, 1e-3); return (area(x + w * .5, a, b) - area(x - w * .5, a, b)) / w; }

vec3 sky(vec3 r) {
  float e = r.y;
  vec3 c = mix(vec3(1., .36, .16), vec3(.80, .17, .30), smoothstep(-.05, .16, e));
  c = mix(c, vec3(.20, .15, .42), smoothstep(.1, .42, e));
  c = mix(c, vec3(.03, .10, .24), smoothstep(.36, .85, e));
  /* the sun went down on the left */
  c *= .32 + .95 * smoothstep(.75, -.8, r.x);
  /* the far shore, as a dark uneven line */
  float land = .02 + .07 * vn(vec2(r.x * 9., 3.)) ;
  return mix(vec3(.02, .03, .06), c, smoothstep(land - .03, land + .03, e + .06));
}
vec3 light(vec3 n) {
  vec3 l = vec3(1., .47, .34) * 1.0 * pow(max(dot(n, normalize(vec3(-.86, .22, .46))), 0.), 1.25);
  l += vec3(.10, .24, .62) * .42 * max(dot(n, normalize(vec3(.85, .3, .42))), 0.);
  l += mix(vec3(.07, .035, .05), vec3(.055, .075, .17), n.y * .5 + .5);
  /* lamps along the street */
  l += vec3(1., .56, .25) * .55 * exp(-max(vAt.y, 0.) / 1.7) * (1. - max(n.y, 0.) * .6);
  /* the city glow thins out toward the tops */
  return l * mix(1.05, .8, smoothstep(4., 30., vAt.y));
}
vec3 lampOf(float k) { return k < .6 ? vec3(1., .47, .13) : k < .9 ? vec3(1., .62, .27) : vec3(.42, .68, 1.); }
void main() {
  vec3 n = normalize(vN), eye = normalize(cameraPosition - vW);
  bool back = dot(n, eye) < 0.;
  vec3 wall = vTint * vTint;
  float seed = max(vTower, 0.) * 13.7;
  vec2 q = abs(n.y) > .7 ? vAt.xz : vec2(vAt.x + vAt.z, vAt.y);
  /* stucco: a faint mottle, and rain marks that run down from the ledges */
  float worn = (vn(q * .7 + seed) - .5) * .16 + (vn(q * 5. + seed) - .5) * .07;
  if (abs(n.y) < .7) worn -= smoothstep(.55, .95, vn(vec2(q.x * 4. + seed, q.y * .22))) * .13;
  wall *= 1. + worn;
  vec3 lit = light(n), col;

  if (vHeap > .5 || (back && vMat > 9.5)) {
    /* broken concrete */
    col = vec3(.34, .31, .28) * (1. + worn * 2.) * light(back ? -n : n);
  } else if (vMat > 9.5) {
    float style = floor(vMat - 10. + .5);
    vec2 uv = vUv2, w = fwidth(uv);
    float gx, gy, shade = 1., share = .3;
    if (style < .5) { gx = stripe(uv.x, .05, .95, w.x); gy = stripe(uv.y, .13, 1., w.y); share = .2; }
    else if (style < 2.5) { gx = stripe(uv.x, .05, .95, w.x) * stripe(uv.x / 5., .0, .84, w.x / 5.); gy = stripe(uv.y, .0, .86, w.y); share = .36; }
    else if (style < 3.5) { gx = stripe(uv.x, .17, .83, w.x); gy = stripe(uv.y, .24, .82, w.y); share = .34; }
    else if (style < 4.5) { gx = stripe(uv.x, .13, .87, w.x); gy = stripe(uv.y, .14, .84, w.y); share = .32; }
    else { gx = stripe(uv.x, .06, .94, w.x); gy = stripe(uv.y, .12, 1., w.y); share = .24; }
    float glass = gx * gy;
    /* under a balcony the wall is in shadow, deepest right below the slab */
    float v = fract(uv.y);
    if (style > .5 && style < 2.5) shade = mix(.34, .8, smoothstep(1., .25, v));
    else if (style > 2.5 && style < 3.5) shade = mix(.5, 1., smoothstep(1., .72, v));
    vec3 solid = style < .5 ? vec3(.05, .065, .08) : wall;
    col = solid * lit * shade;

    /* each pane hangs a little differently */
    vec2 id = floor(uv);
    vec3 m = normalize(n + (vec3(h2(id + seed), h2(id + seed + 5.), .5) - .5) * vec3(.05, .035, 0.));
    vec3 r = reflect(-eye, m);
    r.y = r.y * .8 + vAt.y * .017 + .02;
    float f = .10 + .90 * pow(1. - max(dot(m, eye), 0.), 4.);
    vec3 body = style < .5 ? vec3(.010, .045, .065) : vec3(.012, .026, .036);
    vec3 pane = body + sky(r) * (style < .5 || style > 4.5 ? .26 + f : .10 + f * .6) * mix(1., shade, .6);

    /* rooms: two or three bays wide, lit from the ceiling, some with the curtains drawn */
    vec2 room = vec2(floor(uv.x / (style < .5 ? 3. : 2.)), id.y);
    float luck = h2(room + seed + 1.7), kind = h2(room * 1.7 + seed + 9.1);
    /* lobbies and shops on the ground floor are always open */
    float on = vAt.y < .92 ? 1. : step(1. - share, luck);
    vec3 lamp = lampOf(kind) * (.22 + .95 * pow(h2(room + seed + 23.), 1.6)) * (.55 + .6 * smoothstep(.1, .9, v));
    lamp *= .7 + .3 * vn(vec2(uv.x * 5., uv.y * 3.) + seed);
    float drawn = step(.62, h2(room + 41.)) * step(fract(uv.x / 2.), .5);
    lamp = mix(lamp, lamp * vec3(.62, .50, .42), drawn);
    pane = mix(pane, pane * .4 + lamp, on);
    col = mix(col, pane, glass);
  } else if (vMat < .5) col = wall * lit;
  else if (vMat < 1.5) {
    col = wall * lit * (n.y < -.5 ? .55 : 1.);
    /* a lit room lights the slab above it */
    if (n.y < -.5) col += wall * vec3(1., .62, .3) * .34 * step(.68, h2(vec2(floor(vUv2.x / 2.), floor(vUv2.y)) + seed + 1.7));
  } else if (vMat < 2.5) {
    /* glass balustrade with a steel rail */
    vec3 r = reflect(-eye, n);
    r.y += vAt.y * .017 + .03;
    col = vec3(.03, .075, .09) * (.4 + lit) + sky(r) * .15;
    float post = 1. - stripe(vUv2.x * 1.6, .06, .94, fwidth(vUv2.x) * 1.6);
    col = mix(col, vec3(.55) * lit, max(post * .5, smoothstep(.8, .9, vUv2.y)));
  } else if (vMat < 3.5) col = vTint * vTint * 2.4 + .12;
  else if (vMat < 4.5) col = vec3(1., .04, .03) * (.25 + 2.5 * smoothstep(.2, .9, sin(uTime * 2.1 + seed)));
  else if (vMat < 5.5) {
    /* the promenade: pale paving, a kerb of darker stone, pools of lamplight */
    vec3 pave = vec3(.40, .33, .26) * (1. + worn);
    vec2 g = abs(n.y) > .7 ? vAt.xz : vec2(vAt.x, vAt.y * 2.);
    vec2 fw = fwidth(g);
    pave *= .72 + .28 * stripe(g.x * .8, .03, .97, fw.x * .8) * stripe(g.y * .8, .03, .97, fw.y * .8);
    float pool = exp(-pow(mod(vAt.x + 3., 6.) - 3., 2.) * .32);
    vec3 base = mix(vec3(.10, .12, .20), vec3(.30, .20, .20), max(-n.x, 0.));
    col = pave * (base + vec3(1., .60, .30) * (.16 + .75 * pool) * (n.y > .5 ? 1. : smoothstep(-1.4, 0., vAt.y) * .7));
  } else col = vec3(.25, .22, .2) * lit;

  /* distance cools everything a little */
  col = mix(col, vec3(.045, .035, .085), clamp((-vAt.z - 6.) / 60., 0., .3));
  /* grade: soft shoulder, then to screen values */
  col = max(col * 1.12, 0.);
  col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14);
  col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
  gl_FragColor = vec4(max(col, uInk), 1.);
}
`;
