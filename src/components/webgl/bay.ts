import * as THREE from "three";

/** Height of the water. */
export const SEA = -1.1;

/** A suspension bridge behind the open water: smooth steel and a line of lamps. */
export function bridge() {
  const steel: THREE.BufferGeometry[] = [], lamps: THREE.BufferGeometry[] = [];
  const Z = -26, DECK = 2.6, TOP = 11, A = -26, B = -8, SAG = 3.5;
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) => steel.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed());
  box(-25, DECK, Z, 130, 0.36, 2.6);
  [A, B].forEach((x) => {
    [-1.5, 1.5].forEach((z) => box(x, (TOP + SEA) / 2, Z + z, 0.55, TOP - SEA, 0.55));
    [4.8, 7.6, 10.3].forEach((y) => box(x, y, Z, 0.45, 0.5, 3));
    box(x, SEA + 0.5, Z, 1.8, 1, 4.6);
  });
  // cable height: a hanging curve between the towers, a longer one out to each shore
  const cable = (x: number) => {
    const m = (A + B) / 2, half = (B - A) / 2;
    if (x >= A && x <= B) return SAG + (TOP - SAG) * ((x - m) / half) ** 2;
    const out = (x < A ? A - x : x - B) / 26;
    return DECK + (TOP - DECK) * Math.max(0, 1 - out) ** 1.6;
  };
  [-1.5, 1.5].forEach((z) => {
    const pts = Array.from({ length: 141 }, (_, i) => A - 26 + (i / 140) * (B - A + 52)).map((x) => new THREE.Vector3(x, cable(x), Z + z));
    steel.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 280, 0.11, 5).toNonIndexed());
    for (let x = A - 24; x <= B + 24; x += 1.2) {
      const h = cable(x) - DECK;
      if (h > 0.4) box(x, DECK + h / 2, Z + z, 0.055, h, 0.055);
    }
  });
  for (let x = A - 60; x < B + 40; x += 2.4) lamps.push(new THREE.SphereGeometry(0.17, 8, 6).translate(x, DECK + 0.75, Z + 1.4).toNonIndexed());
  [A, B].forEach((x) => lamps.push(new THREE.SphereGeometry(0.3, 10, 8).translate(x, TOP + 0.5, Z).toNonIndexed()));
  return { steel: join(steel), lamps: join(lamps) };
}

function join(parts: THREE.BufferGeometry[]) {
  const g = new THREE.BufferGeometry();
  (["position", "normal"] as const).forEach((n) => {
    const all = parts.map((p) => p.getAttribute(n).array as Float32Array);
    const out = new Float32Array(all.reduce((a, b) => a + b.length, 0));
    let at = 0;
    all.forEach((a) => {
      out.set(a, at);
      at += a.length;
    });
    g.setAttribute(n, new THREE.BufferAttribute(out, 3));
  });
  parts.forEach((p) => p.dispose());
  return g;
}

export const bridgeVert = /* glsl */ `
uniform float uMirror;
uniform vec4 uBlast;
varying vec3 vN, vP;
void main() {
  vP = position;
  vec3 w = position;
  /* the wave breaks it into lengths, which drop one after another */
  float part = floor(position.x / 3.), h = fract(sin(part * 91.3) * 4745.5);
  float t = max(uBlast.w - length(vec3(part * 3., 5., -26.) - uBlast.xyz) / 62. - h * .15, 0.);
  w += vec3((h - .5) * 14. * t, 9. * t * h - 15. * t * t, -10. * t * h);
  if (uMirror > .5) w.y = 2. * ${SEA.toFixed(2)} - w.y;
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`;
export const bridgeFrag = /* glsl */ `
precision highp float;
uniform vec3 uCream, uPink, uInk;
uniform float uLamp;
varying vec3 vN, vP;
void main() {
  /* painted steel at dusk: pink light from the left, blue from the right, floodlit from the deck */
  float glow = exp(-abs(vP.y - 2.6) * .28);
  vec3 c = vec3(.055, .065, .11) + vec3(.62, .30, .27) * max(dot(vN, normalize(vec3(-.8, .3, .5))), 0.) + vec3(.08, .14, .30) * max(vN.x, 0.);
  c += vec3(.95, .52, .30) * glow * .42 * (.55 + .45 * abs(vN.z));
  gl_FragColor = vec4(uLamp > .5 ? mix(uPink, vec3(1.), .25) : c, 1.);
}
`;

export const seaVert = /* glsl */ `
varying vec3 vW;
void main() {
  vW = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
/* Night water: it mirrors the city and the bridge, broken up by a slow swell, and fades into the black. */
export const seaFrag = /* glsl */ `
precision highp float;
uniform vec3 uCream, uPink, uInk;
uniform sampler2D uRefl;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uBlast;
varying vec3 vW;
float hash(vec2 p) { p = fract(p * vec2(127.31, 311.73)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float swell(vec2 p) {
  float t = uTime;
  float h = noise(p * vec2(.16, .42) + vec2(t * .16, t * .3));
  h += .5 * noise(p * vec2(.42, 1.1) + vec2(-t * .22, t * .42));
  h += .25 * noise(p * vec2(1., 2.5) + vec2(t * .35, t * .6));
  return h / 1.75;
}
void main() {
  float far = length(vW - cameraPosition);
  float h = swell(vW.xz);
  float slope = (swell(vW.xz + vec2(0., .35)) - h) / .35;
  float side = (swell(vW.xz + vec2(.5, 0.)) - h) / .5;
  float calm = 60. / (60. + far);
  vec2 uv = gl_FragCoord.xy / uRes + vec2(side * .035, slope * .06) * calm;
  vec3 refl = texture2D(uRefl, uv).rgb;
  float near = smoothstep(150., 40., far);
  vec3 col = mix(uInk, vec3(.12, .62, .72), .07 + .2 * h * near);
  col = mix(col, refl, .5);
  /* light on the crests */
  float crest = smoothstep(.1, .34, slope) * smoothstep(.42, .66, h);
  col += uCream * crest * .34 * near;
  /* rings that run out from the impact */
  if (uBlast.w > 0.) {
    float r = length(vW.xz - uBlast.xz), front = uBlast.w * 62.;
    float ring = exp(-pow((r - front) / 2.2, 2.)) + .5 * exp(-pow((r - front * .62) / 1.6, 2.)) + .3 * exp(-pow((r - front * .36) / 1.2, 2.));
    float fade = exp(-uBlast.w * 1.1);
    col = mix(col, mix(uPink, vec3(1.), .55), min(ring * fade, 1.));
    col += uPink * exp(-r / 14.) * fade * .8;
  }
  col = mix(uInk, col, smoothstep(230., 90., far));
  gl_FragColor = vec4(col, 1.);
}
`;
