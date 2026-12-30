import * as THREE from "three";
import { noise1 } from "@/lib/voronoi";
import { release } from "@/lib/webgl";
import { SEA, bridge, bridgeFrag, bridgeVert, seaFrag, seaVert } from "./bay";
import { palmFrag, palmVert, palms } from "./palm";
import { buildCity, cityFrag, type Tower } from "./towers";

/*
 * The hero skyline. Every tower is a shell of wall pieces, all in one mesh. A tower's whole
 * life is a function of one clock, `t`, the seconds since it was hit; the vertex shader places each
 * piece from it, so any number of towers can fall at once.
 *   0            the cursor lands: pieces near the hit fly out
 *   T_FALL       the base gives way and the floors drop into a heap
 *   fall + 2 s   the heap clears and the tower goes back up, floor by floor
 */
const T_FALL = 0.5;
const GRAVITY = 17;
const WAIT = 2;
const CLEAR = 0.35;
const BUILD = 1.7;
const DIVE = 0.62;
const MAX = 26;
const PUFFS = 90;

const span = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const ease = (t: number) => t * t * (3 - 2 * t);
const fallTime = (h: number) => T_FALL + Math.sqrt((2 * h) / GRAVITY);

/*
 * The way out of the hero, in seconds: a giant cursor drops into the bay, the blast throws the city
 * outwards, the camera charges into it, and squares of black close over the picture.
 */
export const OUTRO = 3.5;
/** When the cursor hits the water. */
export const IMPACT = 0.95;
const SPREAD = 62; // speed of the shock wave

const shared = /* glsl */ `
uniform float uTime, uMirror;
uniform vec4 uBlast; /* xyz of the impact, w: seconds since (negative: not yet) */
uniform vec4 uHit[${MAX}];   /* xyz of the hit, w: seconds since (negative: standing) */
uniform vec4 uBase[${MAX}];  /* centre x, centre z, height, half width */
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float fallen(float H) { return ${T_FALL.toFixed(2)} + sqrt(2. * H / ${GRAVITY.toFixed(1)}); }
`;

const vert = /* glsl */ `
attribute vec3 aPos, aInfo; /* the middle of its piece; seed, material, tower */
attribute vec2 aUv;
attribute vec4 aTint;
${shared}
varying vec3 vN, vW, vAt, vTint;
varying vec2 vUv2;
varying float vMat, vHeap, vTower;
mat3 turn(vec3 a) {
  vec3 s = sin(a), c = cos(a);
  return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y, c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
}
void main() {
  vec3 p = aPos, spin = vec3(0.);
  float size = 1., seed = aInfo.x;
  vHeap = 0.;
  if (aInfo.z >= 0.) {
    int i = int(aInfo.z + .5);
    vec4 hit = uHit[i], base = uBase[i];
    float t = hit.w, H = base.z;
    if (t >= 0.) {
      float r1 = h1(seed + 1.7) - .5, r2 = h1(seed + 3.1) - .5, r3 = h1(seed + 5.9);
      float down = fallen(H);
      float again = down + ${WAIT.toFixed(1)};
      float heap = .25 + r3 * r3 * 1.7;
      if (t < again + ${CLEAR.toFixed(2)}) {
        /* demolition: everything above drops; a block that reaches the heap joins it */
        float fall = max(t - ${T_FALL.toFixed(2)}, 0.);
        float drop = .5 * ${GRAVITY.toFixed(1)} * fall * fall;
        /* the lowest floors go first, so the top hangs for a moment */
        float lag = smoothstep(0., .45, fall - aPos.y / H * .22);
        float y = aPos.y - drop * lag;
        vec2 lean = normalize(base.xy - hit.xz + .001) * (aPos.y / H) * fall * 1.1;
        p.xz += lean * step(heap, y);
        p.xz += vec2(r1, r2) * fall * .5;
        float landed = sqrt(2. * max(aPos.y - heap, 0.) / ${GRAVITY.toFixed(1)}) + aPos.y / H * .12;
        float roll = 1. - exp(-max(fall - landed, 0.) * 5.);
        if (y < heap) {
          y = heap;
          vHeap = 1.;
          p.xz += vec2(r1, r2) * roll * (2.6 + base.w * 1.5);
          spin = vec3(r1, r3, r2) * 5. * roll;
          size = mix(1., .45 + r3 * .4, roll);
        }
        p.y = y;
        /* the blast: blocks around the hit are thrown out first */
        float d = distance(aPos, hit.xyz);
        if (d < 2.7) {
          vec3 v = normalize(aPos - vec3(base.x, hit.y - .6, base.y) + vec3(r1, r2 + .3, r3) * 1.4) * (6. + 8. * r3) * (1.15 - d / 3.4);
          v.z += 4. * r3;
          p = aPos + v * t - vec3(0., .5 * ${GRAVITY.toFixed(1)} * t * t, 0.);
          p.y = max(p.y, .3);
          if (p.y <= .31) p.xz = aPos.xz + v.xz * min(t, .5 * (v.y + sqrt(v.y * v.y + 2. * ${GRAVITY.toFixed(1)} * aPos.y)) / ${(GRAVITY / 2).toFixed(1)});
          spin = vec3(r1, r2, r3) * min(t, 1.6) * 14.;
          size = .62;
        }
        size *= 1. - smoothstep(again, again + ${CLEAR.toFixed(2)}, t);
      } else {
        /* rebuild: a floor at a time, each dropping in from just above */
        float k = (t - again - ${CLEAR.toFixed(2)}) / ${BUILD.toFixed(1)} - aPos.y / H * .86 - seed * .03;
        float e = clamp(k / .11, 0., 1.);
        size = step(.001, e);
        p.y += (1. - e) * (1. - e) * 2.6;
      }
    }
  }
  if (aInfo.z >= 0. && uBlast.w > 0.) {
    vec3 away = p - uBlast.xyz;
    float d = length(away), t = uBlast.w - d / ${SPREAD.toFixed(1)};
    if (t > 0.) {
      vec3 r = vec3(h1(seed + 2.3), h1(seed + 4.1), h1(seed + 6.7));
      vec3 v = normalize(away / d + vec3(r.x - .5, r.y * .9, r.z - .3)) * (13. + 26. * r.z * r.z) * exp(-d / 70.);
      p += v * t * 1.25;
      p.y -= 7. * t * t;
      spin += (r - .5) * 11. * t;
    }
  }
  vec3 n = normal, q = position * size;
  if (spin != vec3(0.)) { mat3 m = turn(spin); n = m * n; q = m * q; }
  vN = n;
  vMat = aInfo.y;
  vUv2 = aUv;
  vTint = aTint.rgb;
  vTower = aInfo.z;
  vAt = aPos + position; /* where it stands, for textures that stay on the wall */
  vec3 w = p + q;
  vW = w;
  if (uMirror > .5) w.y = 2. * SEA - w.y; /* upside down, for the reflection */
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`.replace("SEA", SEA.toFixed(2));

const dustVert = /* glsl */ `
attribute vec3 aDust; /* seed, tower, order */
${shared}
varying vec2 vQ;
varying float vA, vS;
void main() {
  int i = int(aDust.y + .5);
  vec4 hit = uHit[i], base = uBase[i];
  float s = aDust.x, a = h1(s + 9.) * 6.2832;
  float down = fallen(base.z);
  /* most of the dust rolls out along the ground as the floors land; a little puffs from the hit */
  float puff = step(aDust.z, 14.);
  float t0 = mix(${T_FALL.toFixed(2)} + .25 + h1(s) * (down - ${T_FALL.toFixed(2)}), h1(s) * .12, puff);
  float life = mix(1.3 + h1(s + 2.) * 1., .7, puff);
  float t = hit.w - t0;
  float k = t / life;
  vec3 p = vec3(-99.);
  float size = 0.;
  if (hit.w >= 0. && k > 0. && k < 1.) {
    float out1 = 1. - exp(-t * 2.4);
    float r = base.w * .7 + out1 * (2.6 + h1(s + 4.) * 6.);
    p = vec3(base.x + cos(a) * r, .4 + h1(s + 6.) * (.8 + 5.2 * out1 * k), base.y + abs(sin(a)) * r + base.w);
    if (puff > .5) p = hit.xyz + vec3(cos(a), sin(a), .7) * out1 * (1. + 2.2 * h1(s + 4.));
    size = 2.5 * (.8 + 1.7 * h1(s + 7.)) * (.4 + .9 * sqrt(k)) * mix(1., .6, puff);
  }
  vA = 1. - k * k;
  vS = h1(s + 8.);
  vQ = position.xy + .5;
  vec4 mv = viewMatrix * vec4(p, 1.);
  mv.xy += position.xy * size;
  gl_Position = projectionMatrix * mv;
}
`;
/* Dust: soft, ragged puffs, lit from above */
const dustFrag = /* glsl */ `
precision highp float;
uniform vec3 uCream, uInk;
varying vec2 vQ;
varying float vA, vS;
float h2(vec2 p) { p = fract(p * vec2(127.31, 311.73)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y);
}
void main() {
  vec2 p = vQ - .5;
  float rag = vn(vQ * 4. + vS * 40.) * .6 + vn(vQ * 9. + vS * 70.) * .4;
  float a = smoothstep(.5, .1, length(p) + (rag - .5) * .34) * vA * .62;
  vec3 col = mix(vec3(.30, .25, .25), vec3(.80, .68, .60), clamp(.45 + p.y + (rag - .5) * .8, 0., 1.));
  gl_FragColor = vec4(col, a);
}
`;

/** The cursor from the DevFest logo. "#" is its pink body, "o" the white outline. */
const ARROW = [
  "oo.........", "o#o........", "o##o.......", "o###o......", "o####o.....", "o#####o....", "o######o...",
  "o#######o..", "o########o.", "o#####ooooo", "o##o##o....", "o#o.o##o...", "oo..o##o...", ".....oo....",
];

/** The column of water: drops shot up and out of the impact. */
const sprayVert = /* glsl */ `
attribute float aSeed;
${shared}
uniform vec3 uCream, uPink;
varying vec3 vC;
void main() {
  float t = max(uBlast.w, 0.), a = h1(aSeed) * 6.2832, r1 = h1(aSeed + .3), r2 = h1(aSeed + .7);
  float up = 14. + 44. * r1 * r1, out1 = (3. + 20. * r2) * (1.3 - r1);
  vec3 p = uBlast.xyz + vec3(cos(a) * out1 * t, up * t - 13. * t * t, sin(a) * out1 * t);
  float size = (.1 + .34 * r2 * r2) * smoothstep(0., .08, t);
  vec3 q = position * size;
  float lit = max(dot(normal, normalize(vec3(-.45, .65, .62))), 0.);
  vC = (h1(aSeed + .9) > .45 ? uPink : uCream) * (.3 + .75 * lit) + pow(lit, 24.) * .5;
  vec3 w = p + q;
  if (uMirror > .5) w.y = 2. * SEA - w.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}
`.replace("SEA", SEA.toFixed(2));

/* Laid over the picture during the blast: a flash, then squares that close in from the impact. */
const veilFrag = /* glsl */ `
precision highp float;
uniform vec3 uPink, uInk;
uniform vec2 uRes, uMid;
uniform float uFlash, uClose;
float h2(vec2 p) { p = fract(p * vec2(127.31, 311.73)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
void main() {
  float cell = uRes.y / 30.;
  vec2 c = floor(gl_FragCoord.xy / cell);
  vec2 m = uMid * uRes;
  float far = length(max(m, uRes - m));
  float d = length((c + .5) * cell - m) / far + h2(c) * .3;
  float w = uClose * 1.42;
  float shut = step(d, w), edge = shut * step(w - .09, d);
  float r = length(gl_FragCoord.xy - m) / uRes.y;
  vec3 col = mix(uInk, uPink, edge);
  float a = shut;
  vec3 glow = mix(uPink, vec3(1.), smoothstep(.7, .1, r));
  float f = uFlash * exp(-r * 1.6);
  gl_FragColor = vec4(mix(glow, col, a), max(a, f));
}
`;

type Strike = { mesh: THREE.Mesh; tower: number; hit: THREE.Vector3; at: THREE.Vector3; from: THREE.Vector3; t: number };

export class CityField {
  /** Seconds into the way out, 0 to OUTRO. Set by the scroll. */
  outro = 0;
  readonly length = OUTRO;
  private bomb!: THREE.Mesh;
  private spray!: THREE.Mesh;
  private hole = new THREE.Vector3();
  pointer: { x: number; y: number } | null = null;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 260);
  private towers: Tower[] = [];
  private uniforms: Record<string, THREE.IUniform>;
  private strikes: Strike[] = [];
  private arrow: THREE.BufferGeometry;
  private arrowMat: THREE.ShaderMaterial;
  private ray = new THREE.Raycaster();
  private look = new THREE.Vector2();
  private shake = 0;
  private time = 0;
  private raf = 0;
  private last = 0;
  private portrait = false;
  private trash: { dispose(): void }[] = [];
  /** What the water reflects, and what is left out of it. */
  private mirror = new THREE.WebGLRenderTarget(1, 1, { samples: 0 });
  private dry: THREE.Object3D[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    const css = getComputedStyle(document.documentElement);
    const col = (n: string) => {
      const v = parseInt(css.getPropertyValue(n).trim().slice(1), 16);
      return new THREE.Vector3((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
    };
    const ink = col("--ink");
    this.renderer.setClearColor(new THREE.Color().setRGB(ink.x, ink.y, ink.z, THREE.SRGBColorSpace));

    const { geometry: g, towers } = buildCity();
    this.towers = towers;
    const box = new THREE.BoxGeometry(1, 1, 1);

    const at = (i: number) => this.towers[i];
    this.uniforms = {
      uCream: { value: col("--cream") }, uPink: { value: col("--pink") }, uInk: { value: ink }, uTime: { value: 0 }, uMirror: { value: 0 }, uBlast: { value: new THREE.Vector4(0, 0, 0, -1) },
      uMid: { value: new THREE.Vector2(0.5, 0.5) }, uFlash: { value: 0 }, uClose: { value: 0 },
      uRefl: { value: this.mirror.texture }, uRes: { value: new THREE.Vector2(1, 1) },
      uHit: { value: Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, 0, -1)) },
      uBase: { value: Array.from({ length: MAX }, (_, i) => (at(i) ? new THREE.Vector4(at(i).x, at(i).z, at(i).H, at(i).half) : new THREE.Vector4(0, 0, 1, 1))) },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: cityFrag, uniforms: this.uniforms, side: THREE.DoubleSide });
    const city = new THREE.Mesh(g, mat);
    city.frustumCulled = false;
    this.scene.add(city);

    // the bay
    const span = bridge();
    ([[span.steel, 0], [span.lamps, 1]] as const).forEach(([geo, lamp]) => {
      const m = new THREE.ShaderMaterial({ vertexShader: bridgeVert, fragmentShader: bridgeFrag, side: THREE.DoubleSide, uniforms: { ...this.uniforms, uLamp: { value: lamp } } });
      const mesh = new THREE.Mesh(geo, m);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.trash.push(geo, m);
    });
    const palmGeo = palms([[-44, 3.2, 6.4], [-36.5, 3.8, 5.6], [-26.6, 3.6, 7.2], [-20.6, 4.2, 5.4], [-4.6, 3.8, 6.8], [5.6, 4.6, 5.8], [11.8, 3.4, 7.4], [17.6, 5, 6], [28.6, 5.2, 7], [34, 4, 5.6], [41, 4.6, 6.8]]);
    const palmMat = new THREE.ShaderMaterial({ vertexShader: palmVert, fragmentShader: palmFrag, uniforms: this.uniforms, side: THREE.DoubleSide });
    const grove = new THREE.Mesh(palmGeo, palmMat);
    grove.frustumCulled = false;
    this.scene.add(grove);
    this.trash.push(palmGeo, palmMat);
    const seaGeo = new THREE.PlaneGeometry(700, 500).rotateX(-Math.PI / 2).translate(0, SEA, -80);
    const seaMat = new THREE.ShaderMaterial({ vertexShader: seaVert, fragmentShader: seaFrag, uniforms: this.uniforms });
    const sea = new THREE.Mesh(seaGeo, seaMat);
    this.scene.add(sea);
    this.dry.push(sea);
    this.trash.push(seaGeo, seaMat, this.mirror);

    const quad = new THREE.PlaneGeometry(1, 1);
    const dg = new THREE.InstancedBufferGeometry();
    dg.index = quad.index;
    dg.setAttribute("position", quad.getAttribute("position"));
    const dust: number[] = [];
    this.towers.forEach((_, i) => {
      for (let k = 0; k < PUFFS; k++) dust.push(i * 7.13 + k * 0.731, i, k);
    });
    dg.setAttribute("aDust", new THREE.InstancedBufferAttribute(new Float32Array(dust), 3));
    dg.instanceCount = dust.length / 3;
    const dustMat = new THREE.ShaderMaterial({ vertexShader: dustVert, fragmentShader: dustFrag, uniforms: this.uniforms, transparent: true, depthWrite: false });
    const cloud = new THREE.Mesh(dg, dustMat);
    cloud.frustumCulled = false;
    this.scene.add(cloud);
    this.dry.push(cloud);

    // the cursor as solid pixels, its tip at the origin
    const parts: number[] = [], norm: number[] = [], tint: number[] = [];
    const cube = box.toNonIndexed();
    const cp = cube.getAttribute("position"), cn = cube.getAttribute("normal");
    ARROW.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ".") return;
      for (let k = 0; k < cp.count; k++) {
        parts.push((cp.getX(k) + i) * 0.42, (cp.getY(k) - j) * 0.42, cp.getZ(k) * 0.9);
        norm.push(cn.getX(k), cn.getY(k), cn.getZ(k));
        tint.push(ch === "#" ? 1 : 0);
      }
    }));
    this.arrow = new THREE.BufferGeometry();
    this.arrow.setAttribute("position", new THREE.Float32BufferAttribute(parts, 3));
    this.arrow.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    this.arrow.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 1));
    this.arrowMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: "attribute float aTint; varying float vT, vS; void main() { vT = aTint; vS = normal.z > .5 ? 1. : .55; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "precision highp float; uniform vec3 uPink, uInk; varying float vT, vS; void main() { gl_FragColor = vec4(mix(uInk, mix(vec3(1.), uPink, vT), vS), 1.); }",
    });
    this.bomb = new THREE.Mesh(this.arrow, this.arrowMat);
    this.bomb.scale.setScalar(4.2);
    this.bomb.visible = false;
    this.scene.add(this.bomb);

    // water and light thrown up by the impact
    const sg = new THREE.InstancedBufferGeometry();
    const drop = new THREE.SphereGeometry(0.5, 8, 6);
    sg.index = drop.index;
    sg.setAttribute("position", drop.getAttribute("position"));
    sg.setAttribute("normal", drop.getAttribute("normal"));
    sg.setAttribute("aSeed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: 1500 }, (_, i) => i + 1), 1));
    sg.instanceCount = 1500;
    const sm = new THREE.ShaderMaterial({ vertexShader: sprayVert, fragmentShader: "precision highp float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }", uniforms: this.uniforms });
    this.spray = new THREE.Mesh(sg, sm);
    this.spray.frustumCulled = false;
    this.spray.visible = false;
    this.scene.add(this.spray);
    const vm = new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(position.xy * 2., 0., 1.); }", fragmentShader: veilFrag, uniforms: this.uniforms, transparent: true, depthTest: false, depthWrite: false });
    const veil = new THREE.Mesh(quad, vm);
    veil.frustumCulled = false;
    veil.renderOrder = 9;
    this.scene.add(veil);
    this.dry.push(veil);
    this.trash.push(sg, sm, vm, drop);
    this.trash.push(...towers.map((t) => t.solid.geometry), g, mat, dg, dustMat, box, quad, cube, this.arrow, this.arrowMat);

    // opening: the city goes up from left to right, with the same move as a rebuild
    this.towers.forEach((t, i) => {
      t.t = fallTime(t.H) + WAIT + CLEAR + 0.02 + (46 - t.x) * 0.008 + noise1(i, 5) * 0.2;
    });
  }

  /** Builds the shaders without holding up the page. */
  warm() {
    return this.renderer.compileAsync(this.scene, this.camera);
  }

  resize(W: number, H: number) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(W, H, false);
    this.portrait = W < H;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    const d = this.renderer.getPixelRatio();
    this.uniforms.uRes.value.set(W * d, H * d);
    this.mirror.setSize(Math.round((W * d) / 2), Math.round((H * d) / 2));
    this.place();
    this.render();
  }

  private render() {
    this.uniforms.uTime.value = this.time;
    this.uniforms.uMirror.value = 1;
    this.dry.forEach((m) => (m.visible = false));
    this.strikes.forEach((s) => (s.mesh.visible = false));
    this.renderer.setRenderTarget(this.mirror);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.uniforms.uMirror.value = 0;
    this.dry.forEach((m) => (m.visible = true));
    this.strikes.forEach((s) => (s.mesh.visible = true));
    this.renderer.render(this.scene, this.camera);
  }

  private place() {
    const cam = this.camera, o = this.outro;
    // the view drifts by itself; the pointer only adds to it
    const calm = 1 - span(o, 0, 0.7);
    const kx = (this.look.x + Math.sin(this.time * 0.21) * 2.1) * calm, ky = (this.look.y + Math.sin(this.time * 0.17 + 1) * 0.7) * calm;
    const from = this.portrait ? new THREE.Vector3(19 + kx, 14, 172) : new THREE.Vector3(-3 + kx * 2, 7.5 + ky, 74);
    const look = this.portrait ? new THREE.Vector3(21, 34, -6) : new THREE.Vector3(2, 13.6, -6);
    this.hole.set(this.portrait ? 21 : -12.5, SEA, this.portrait ? 14 : 5);
    if (o > 0) {
      // rise and turn to the water, hold for the blast, then charge into it
      const a = ease(span(o, 0, IMPACT)), b = span(o, IMPACT + 0.25, OUTRO - 0.5) ** 2;
      const back = this.portrait ? 120 : 62;
      from.lerp(new THREE.Vector3(this.hole.x + 5 * (1 - b), 17 - 9 * b, this.hole.z + back), a);
      look.lerp(new THREE.Vector3(this.hole.x, 8 - 4 * b, this.hole.z - 6), a);
      from.z -= (back - 9) * b;
    }
    cam.position.copy(from);
    cam.lookAt(look);
    const t = o - IMPACT, shake = Math.max(this.shake, t > 0 ? 2.6 * Math.exp(-t * 2.6) : 0);
    if (shake > 0.001) {
      cam.position.x += Math.sin(this.time * 71) * shake * 0.5;
      cam.position.y += Math.cos(this.time * 83) * shake * 0.5;
    }
    cam.updateMatrixWorld();

    const u = this.uniforms;
    (u.uBlast.value as THREE.Vector4).set(this.hole.x, this.hole.y, this.hole.z, t);
    u.uFlash.value = t > 0 ? Math.exp(-t * 4.5) : 0;
    u.uClose.value = span(o, IMPACT + 0.95, OUTRO - 0.6);
    this.spray.visible = t > 0;
    const drop = span(o, 0.2, IMPACT);
    this.bomb.visible = drop > 0 && t < 0.03;
    if (this.bomb.visible) {
      const k = drop * drop;
      this.bomb.position.set(this.hole.x + 26 * (1 - k), this.hole.y + 62 * (1 - k), this.hole.z + 16 * (1 - k));
      this.bomb.quaternion.copy(cam.quaternion);
      this.bomb.rotateZ(Math.atan2(-62, -26) - Math.atan2(14, -6.5));
    }
    const mid = this.centre();
    (u.uMid.value as THREE.Vector2).set(mid.x, 1 - mid.y);
  }

  /** Where the blast is in the view, as shares of its width and height. */
  centre() {
    const p = this.hole.clone().project(this.camera);
    return { x: Math.min(0.9, Math.max(0.1, p.x / 2 + 0.5)), y: Math.min(0.95, Math.max(0.2, 0.5 - p.y / 2)) };
  }

  /** The standing tower under a point of the view (-1 to 1), and exactly where the point meets it. */
  private pick(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    let best: { tower: number; hit: THREE.Vector3; at: THREE.Vector3; d: number } | null = null;
    this.towers.forEach((t, i) => {
      if (t.t >= 0 || t.pending) return;
      const [h] = this.ray.intersectObject(t.solid);
      if (h && (!best || h.distance < best.d)) best = { tower: i, hit: h.point.clone(), at: new THREE.Vector3(), d: h.distance };
    });
    return best as { tower: number; hit: THREE.Vector3; at: THREE.Vector3; d: number } | null;
  }

  over(x: number, y: number) {
    return !!this.pick(x, y);
  }

  /** Sends the cursor into whatever tower is under the point. */
  strike(x: number, y: number) {
    const p = this.outro > 0 ? null : this.pick(x, y);
    if (!p) return false;
    this.towers[p.tower].pending = true;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    const side = x > 0.45 ? -1 : 1;
    p.at.copy(p.hit);
    const from = p.at.clone().addScaledVector(right, side * 20).addScaledVector(up, 26);
    from.z += 22;
    const mesh = new THREE.Mesh(this.arrow, this.arrowMat);
    mesh.quaternion.copy(this.camera.quaternion);
    // the drawn cursor points up and to the left; swing its tip onto the flight path
    const aim = Math.atan2(-26, -side * 20), drawn = Math.atan2(14, -6.5);
    mesh.rotateZ(aim - drawn);
    this.scene.add(mesh);
    this.strikes.push({ mesh, tower: p.tower, hit: p.hit, at: p.at, from, t: 0 });
    return true;
  }

  private step(dt: number) {
    this.time += dt;
    const e = 1 - Math.exp(-dt * 3);
    this.look.x += ((this.pointer?.x ?? 0) - this.look.x) * e;
    this.look.y += ((this.pointer?.y ?? 0) - this.look.y) * e;
    this.shake *= Math.exp(-dt * 5);
    this.strikes = this.strikes.filter((s) => {
      s.t += dt;
      const k = Math.min(1, s.t / DIVE);
      s.mesh.position.lerpVectors(s.from, s.at, k * k * (0.4 + 0.6 * k));
      if (k < 1) return true;
      this.scene.remove(s.mesh);
      const t = this.towers[s.tower];
      t.t = 0;
      t.pending = false;
      const hit = this.uniforms.uHit.value[s.tower] as THREE.Vector4;
      hit.set(s.hit.x, s.hit.y, s.hit.z, 0);
      this.shake = 1;
      return false;
    });
    this.towers.forEach((t, i) => {
      if (t.t < 0) return;
      const down = fallTime(t.H);
      const before = t.t;
      t.t += dt;
      if (before < down && t.t >= down) this.shake = Math.max(this.shake, 0.55);
      if (t.t > down + WAIT + CLEAR + BUILD + 0.1) t.t = -1;
      (this.uniforms.uHit.value[i] as THREE.Vector4).w = t.t;
    });
  }

  private draw(dt: number) {
    this.step(dt);
    this.place();
    this.render();
  }

  /** Finished city, one frame: for reduced motion. */
  still() {
    this.towers.forEach((t, i) => {
      t.t = -1;
      (this.uniforms.uHit.value[i] as THREE.Vector4).w = -1;
    });
    this.draw(0);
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
  dispose() {
    this.stop();
    this.trash.forEach((t) => t.dispose());
    this.renderer.dispose();
    release(this.renderer.getContext(), this.renderer.domElement);
  }
}
