import * as THREE from "three";
import { noise1 } from "@/lib/voronoi";
import { SEA } from "./bay";

/** Coconut palms in one geometry: a leaning, ringed trunk and arching fronds made of single leaflets. */
export function palms(spots: [x: number, z: number, height: number][]) {
  const pos: number[] = [], nor: number[] = [], sway: number[] = [], leaf: number[] = [];
  // what the next triangles are made of: 0 to 1 up the trunk, 2 to 3 along a leaf, 4 a coconut
  let stuff = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  // `w`: how far each corner gives way to the wind
  const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, w: [number, number, number]) => {
    n.crossVectors(a.subVectors(q, p), b.subVectors(r, p)).normalize();
    if (n.y < 0) n.negate();
    [p, q, r].forEach((v, i) => {
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      sway.push(w[i]);
      leaf.push(stuff);
    });
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  spots.forEach(([X, Z, h], t) => {
    const r = (i: number, k: number) => noise1(i + t * 31, k);
    const lean = (r(0, 1) - 0.5) * 2.6, back = (r(0, 2) - 0.5) * 0.8;
    const stem = (s: number) => V(X + lean * s ** 1.9, h * s, Z + back * s ** 1.9);
    const RINGS = 22, SIDES = 7;
    const ring = (i: number) => {
      const s = i / RINGS, c = stem(s);
      const rad = (0.15 + 0.1 * (1 - s) + 0.16 * Math.exp(-s * 16)) * (i % 2 ? 1 : 0.86);
      return Array.from({ length: SIDES }, (_, k) => {
        const g = (k / SIDES) * Math.PI * 2;
        return V(c.x + Math.cos(g) * rad, c.y, c.z + Math.sin(g) * rad);
      });
    };
    for (let i = 0; i < RINGS; i++) {
      const p = ring(i), q = ring(i + 1), u = ((i / RINGS) ** 2) * 0.5, v = (((i + 1) / RINGS) ** 2) * 0.5;
      stuff = i / RINGS;
      for (let k = 0; k < SIDES; k++) {
        const m = (k + 1) % SIDES;
        tri(p[k], q[k], q[m], [u, v, v]);
        tri(p[k], q[m], p[m], [u, v, u]);
      }
    }
    const top = stem(1);
    // coconuts under the crown
    stuff = 4;
    for (let k = 0; k < 6; k++) {
      const g = k * 1.05 + r(k, 11), c = V(top.x + Math.cos(g) * 0.24, top.y - 0.2 - r(k, 12) * 0.16, top.z + Math.sin(g) * 0.24), R = 0.17;
      const P = [V(R, 0, 0), V(0, 0, R), V(-R, 0, 0), V(0, 0, -R)].map((v) => v.add(c)), hi = c.clone().add(V(0, R, 0)), lo = c.clone().add(V(0, -R * 1.2, 0));
      P.forEach((p, j) => {
        tri(p, P[(j + 1) % 4], hi, [0.5, 0.5, 0.5]);
        tri(p, P[(j + 1) % 4], lo, [0.5, 0.5, 0.5]);
      });
    }
    const FRONDS = 15;
    for (let f = 0; f < FRONDS; f++) {
      const turn = (f / FRONDS) * Math.PI * 2 * 2.618 + r(f, 3) * 0.5;
      const rise = 1.15 - (f / FRONDS) * 1.35 + (r(f, 4) - 0.5) * 0.25;
      const L = h * (0.42 + r(f, 5) * 0.1), fall = 0.62 + r(f, 6) * 0.25;
      const out = V(Math.cos(turn), 0, Math.sin(turn)), side = V(-out.z, 0, out.x);
      const rib = (s: number) => top.clone().addScaledVector(out, L * s * Math.cos(rise * (1 - s * 0.35)) * 0.95 + L * 0.12 * s).add(V(0, L * (Math.sin(rise) * s - fall * s * s), 0));
      const N = 20;
      for (let i = 0; i < N; i++) {
        const s = i / N, e = (i + 1) / N, p = rib(s), q = rib(e), along = q.clone().sub(p).normalize();
        stuff = 2 + s;
        const thick = 0.05 * (1 - s) + 0.012;
        tri(p.clone().addScaledVector(side, thick), q, p.clone().addScaledVector(side, -thick), [0.5 + s, 0.5 + e, 0.5 + s]);
        if (i < 2) continue;
        // leaflets: longest in the middle of the frond, swept forward and hanging
        const len = L * 0.3 * Math.sin(Math.PI * (0.12 + s * 0.8)) * (0.85 + r(i + f * 20, 7) * 0.3);
        [1, -1].forEach((d) => {
          const tip = p.clone().addScaledVector(side, d * len * 0.72).addScaledVector(along, len * 0.62).add(V(0, -len * (0.34 + r(i + f * 20, d > 0 ? 8 : 9) * 0.3), 0));
          tri(p, p.clone().addScaledVector(along, L * 0.045), tip, [0.5 + s, 0.5 + s, 0.8 + s * 1.2]);
        });
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aLeaf", new THREE.Float32BufferAttribute(leaf, 1));
  g.setAttribute("aSway", new THREE.Float32BufferAttribute(sway, 1));
  return g;
}

export const palmVert = /* glsl */ `
attribute float aSway, aLeaf;
uniform float uTime, uMirror;
uniform vec4 uBlast;
varying vec3 vN;
varying float vLeaf, vX;
void main() {
  vLeaf = aLeaf;
  vX = position.x + position.z * 2.;
  vec3 w = position;
  float gust = sin(uTime * 1.1 + w.x * .22) + .5 * sin(uTime * 2.3 + w.x * .9 + w.z);
  w.x += gust * .13 * aSway;
  w.y += sin(uTime * 2.7 + w.x * 2.1 + w.z * 1.7) * .05 * aSway * aSway;
  if (uBlast.w > 0.) {
    vec3 away = position - uBlast.xyz;
    float t = max(uBlast.w - length(away) / 62., 0.);
    w += normalize(away + vec3(0., 3., 0.)) * t * (4. + 22. * aSway) + vec3(0., -8. * t * t, 0.);
  }
  if (uMirror > .5) w.y = 2. * ${SEA.toFixed(2)} - w.y;
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;
/* Warm bark, green leaves that yellow toward their ends, and a little pink from the neon behind. */
export const palmFrag = /* glsl */ `
precision highp float;
uniform vec3 uPink;
varying vec3 vN;
varying float vLeaf, vX;
void main() {
  vec3 n = normalize(vN);
  vec3 sun = vec3(.20, .24, .32) + vec3(.95, .62, .48) * max(dot(n, normalize(vec3(-.7, .5, .45))), 0.);
  vec3 col;
  if (vLeaf > 3.5) col = vec3(.42, .26, .12);
  else if (vLeaf > 1.5) {
    float s = vLeaf - 2.;
    col = mix(vec3(.05, .36, .19), vec3(.33, .66, .22), s);
    col = mix(col, vec3(.72, .72, .26), smoothstep(.72, 1., s) * .5);
    col *= .85 + .3 * fract(sin(floor(vX * 3.) * 12.9) * 437.5);
  } else col = mix(vec3(.47, .32, .2), vec3(.66, .5, .34), smoothstep(.2, .8, abs(fract(vLeaf * 11.) - .5) * 2.) * .6);
  col = col * sun + uPink * .12 * max(n.x, 0.);
  gl_FragColor = vec4(col, 1.);
}
`;
