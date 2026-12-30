import * as THREE from "three";
import { release } from "@/lib/webgl";
import { drawEventArt } from "@/components/art/event-art";
import { digitField } from "@/lib/digit-sdf";
import { board } from "@/lib/grid";
import { noise1, type Box, type Fracture, type Pt, type Shard } from "@/lib/voronoi";
import { canvasFont } from "@/lib/type";
import { MAX_PTS, backFrag, backVert, shardFrag, shardVert } from "./shatter-shaders";
import { drawFaces } from "./card-faces";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);

/** The order in which the shards come through: around the clock, but not one after its neighbour. */
const ORDER = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];

export type SceneLabel = { name: string; workshop: boolean };

const texture = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
};

/** The pinned glass scene. `progress` (0 to 1) is set by the scroll; everything follows from it. */
export class ShatterScene {
  /** The glass part of the scroll, 0 to 1. */
  progress = 0;
  /** How far the first cracks have run, 0 to 1, and whether the number is there yet: set by the timeline. */
  crack = 0;
  number = false;
  /** The number leaves upwards, 0 to 1; then the pieces trade places and settle as cards, 0 to 1. */
  rise = 0;
  sort = 0;
  /** The page's own words lie on the panes now. */
  cards = false;
  /** Told how pane `i` is turned, as CSS, so the words on it can turn too. */
  onPane: ((i: number, css: string) => void) | null = null;
  hover = -1;
  pointer = { x: 9999, y: 9999 };
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private quad = new THREE.PlaneGeometry(1, 1);
  private shared: Record<string, THREE.IUniform>;
  private through: number[] = [];
  private pieces: { c: Pt; b: Pt; to: Pt; k: number }[] = [];
  private numH = 0;
  private meshes: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  private state: { hover: number; tx: number; ty: number; words: number }[] = [];
  private raf = 0;
  private last = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.sortObjects = false;
    const css = getComputedStyle(document.documentElement);
    const col = (n: string) => {
      const v = parseInt(css.getPropertyValue(n).trim().slice(1), 16);
      return new THREE.Vector3((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
    };
    this.shared = {
      uView: { value: new THREE.Vector2() },
      uDHalf: { value: new THREE.Vector2(1, 1) },
      uPtr: { value: new THREE.Vector2(9999, 9999) },
      uDpr: { value: 1 },
      uTime: { value: 0 },
      uInk: { value: col("--ink") },
      uGlass: { value: col("--glass") },
      uPink: { value: col("--pink") },
      uDigit: { value: null },
      uArt: { value: null },
      uFace: { value: null },
      uReveal: { value: 0 },
      uCrack: { value: 0 },
      uInset: { value: 0 },
      uReach: { value: 1 },
      uNumber: { value: 0 },
      uNumY: { value: 0 },
      uHub: { value: new THREE.Vector2() },
    };
  }

  layout(W: number, H: number, num: Box, glass: Fracture, labels: SceneLabel[], font: string, headingPx: number, faces: HTMLElement[]) {
    const { shards, splinters } = glass;
    this.shared.uHub.value.set(...glass.hub);
    this.numH = num.h;
    const cards = board(W, H).cells;
    const dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    this.shared.uView.value.set(W, H);
    this.shared.uDpr.value = dpr;
    this.shared.uReach.value = Math.hypot(num.w, num.h) / 2;

    const f = digitField(String(labels.length), font, num, dpr);
    const half = new Uint16Array(f.data.length);
    f.data.forEach((v, i) => (half[i] = THREE.DataUtils.toHalfFloat(v)));
    const dt = new THREE.DataTexture(half, f.w, f.h, THREE.RGFormat, THREE.HalfFloatType);
    dt.minFilter = dt.magFilter = THREE.LinearFilter;
    dt.needsUpdate = true;
    this.shared.uDigit.value?.dispose();
    this.shared.uDigit.value = dt;
    this.shared.uDHalf.value.set(...f.half);

    this.shared.uArt.value?.dispose();
    this.shared.uArt.value = this.drawArt(W, H, dpr, shards, labels, headingPx);
    this.shared.uFace.value?.dispose();
    this.shared.uFace.value = texture(drawFaces(faces, cards, W, H, dpr));

    this.scene.clear();
    this.meshes.forEach((m) => m.material.dispose());
    const back = new THREE.Mesh(this.quad, new THREE.ShaderMaterial({ vertexShader: backVert, fragmentShader: backFrag, uniforms: this.shared, depthTest: false }));
    back.frustumCulled = false;
    this.scene.add(back);
    const pieces: { poly: Shard["poly"]; c: Shard["c"]; by: number }[] = [...shards.map((s, i) => ({ ...s, by: i })), ...splinters];
    this.through = pieces.map((s, i) => ORDER.indexOf(s.by) + (i < shards.length ? 0 : noise1(i, 9) * 1.5));
    this.state = pieces.map((_, i) => this.state[i] ?? { hover: 0, tx: 0, ty: 0, words: 1 });
    this.pieces = pieces.map((s, i) => {
      const box = shards[i]?.box, card = cards[i];
      if (!box) return { c: s.c, b: s.c, to: s.c, k: 1 };
      // a workshop carries a tag under its name, which needs room too
      const tag = labels[i].workshop ? 0.09 : 0;
      return { c: s.c, b: [box.x + box.w / 2, box.y + box.h * (0.5 + tag)], to: [card.x + card.w / 2, card.y + card.h / 2], k: Math.min((card.w * 0.84) / box.w, (card.h * (0.84 - tag * 1.9)) / box.h) };
    });
    this.meshes = pieces.map((s, i) => {
      const pts = Array.from({ length: MAX_PTS }, (_, k) => new THREE.Vector2(...(s.poly[k] ?? [0, 0])));
      const { b, k } = this.pieces[i], hw = i < shards.length ? cards[i].w / 2 / k : 0, hh = i < shards.length ? cards[i].h / 2 / k : 0;
      const xs = [...s.poly.map((p) => p[0]), b[0] - hw, b[0] + hw], ys = [...s.poly.map((p) => p[1]), b[1] - hh, b[1] + hh];
      const m = new THREE.Mesh(
        this.quad,
        new THREE.ShaderMaterial({
          vertexShader: shardVert,
          fragmentShader: shardFrag,
          transparent: true,
          depthTest: false,
          side: THREE.DoubleSide,
          uniforms: {
            ...this.shared,
            uPts: { value: pts },
            uN: { value: Math.min(s.poly.length, MAX_PTS) },
            uBox: { value: new THREE.Vector4(Math.min(...xs) - 14, Math.min(...ys) - 14, Math.max(...xs) + 14, Math.max(...ys) + 14) },
            uC: { value: new THREE.Vector2(...s.c) },
            uPiv: { value: new THREE.Vector2(...s.c) },
            uPos: { value: new THREE.Vector2(...s.c) },
            uCard: { value: new THREE.Vector2(hw, hh) },
            uTo: { value: new THREE.Vector3(...this.pieces[i].to, k) },
            uMorph: { value: 0 },
            uWords: { value: 1 },
            uScale: { value: 1 },
            uSpin: { value: 0 },
            uFade: { value: 1 },
            uTilt: { value: new THREE.Vector2() },
            uLift: { value: 0 },
            uP: { value: 0 },
            uSeed: { value: noise1(i, 7) },
            uHover: { value: 0 },
          },
        }),
      );
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    });
    this.draw(0);
  }

  /** Every drawing and name at its resting place on one view-sized texture. It turns pink on hover. */
  private drawArt(W: number, H: number, dpr: number, shards: Shard[], labels: SceneLabel[], headingPx: number) {
    const c = document.createElement("canvas");
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    const x = c.getContext("2d")!;
    const css = getComputedStyle(document.documentElement);
    const pink = css.getPropertyValue("--pink"), ink = css.getPropertyValue("--ink"), body = css.getPropertyValue("--font-mona");
    x.setTransform(dpr, 0, 0, dpr, c.width / 2, c.height / 2);
    shards.forEach((s, i) => {
      drawEventArt(x, i, s.art.x, s.art.y, s.art.w, s.art.h, W < 700 ? 1.3 : 1.7);
      const { lines, size } = fitName(x, labels[i].name, s.box.w, s.box.h * 0.32, body, headingPx);
      x.textBaseline = "alphabetic";
      x.fillStyle = "#fff";
      // whatever is drawn stays inside the view, also when a piece is narrower than its words
      const keep = (w: number) => Math.max(-W / 2 + 8 + w / 2, Math.min(W / 2 - 8 - w / 2, s.box.x + s.box.w / 2));
      x.font = canvasFont(size, body);
      x.textAlign = "center";
      const cx = keep(Math.max(...lines.map((l) => x.measureText(l).width)));
      // room for the tag at the lower edge of the view
      const tagged = labels[i].workshop ? (W < 700 ? 17 : 24) : 0;
      const top = Math.min(s.box.y + s.box.h * 0.72, H / 2 - 8 - tagged - size * lines.length * 1.12);
      lines.forEach((l, k) => x.fillText(l, cx, top + size * (0.9 + k * 1.08)));
      if (labels[i].workshop) {
        const fs = W < 700 ? 10 : 14;
        x.font = `700 ${fs}px ${body}`;
        const w = x.measureText("Workshop").width + fs;
        const y = top + size * (lines.length * 1.12 + 0.1);
        x.fillStyle = pink;
        const tx = keep(w);
        x.fillRect(tx - w / 2, y, w, fs * 1.5);
        x.fillStyle = ink;
        x.fillText("Workshop", tx, y + fs * 1.1);
      }
    });
    return texture(c);
  }

  private draw(dt: number) {
    const p = this.progress;
    const u = this.shared;
    const t = u.uTime.value;
    const open = smooth(span(p, 0.05, 0.25));
    u.uCrack.value = Math.pow(this.crack, 1.4) * Math.hypot(u.uView.value.x, u.uView.value.y) * 0.8;
    u.uNumber.value = this.number ? 1 : 0;
    u.uReveal.value = smooth(span(p, 0.05, 0.17));
    u.uInset.value = open * (u.uView.value.x < 700 ? 3 : 5.5);
    const { x: W, y: H } = u.uView.value;
    u.uNumY.value = -Math.pow(this.rise, 1.7) * (H / 2 + this.numH);
    const e = 1 - Math.exp(-dt * 9);
    const ptr = u.uPtr.value as THREE.Vector2;
    if (ptr.x > 5000 || this.pointer.x > 5000) ptr.set(this.pointer.x, this.pointer.y);
    else ptr.lerp(this.pointer as THREE.Vector2, e);
    this.meshes.forEach((m, i) => {
      const a = m.material.uniforms;
      const s = this.state[i];
      const start = 0.28 + (this.through[i] / 12) * 0.32;
      const through = smooth(span(p, start, start + 0.24));
      const hump = Math.sin(Math.PI * through);
      s.hover += ((this.hover === i ? 1 : 0) - s.hover) * e;
      const c = a.uC.value as THREE.Vector2;
      const at = this.cards ? (a.uPos.value as THREE.Vector2) : c, lean = this.cards ? 0 : 0.16;
      const hx = this.hover === i ? clamp((this.pointer.x - at.x) / 300, -1, 1) * lean : 0;
      const hy = this.hover === i ? clamp((this.pointer.y - at.y) / 300, -1, 1) * lean : 0;
      s.words += ((this.cards ? 0 : 1) - s.words) * (this.cards ? e * 0.7 : e * 3);
      a.uWords.value = s.words < 0.01 ? 0 : s.words;
      s.tx += (hx - s.tx) * e;
      s.ty += (hy - s.ty) * e;
      const r1 = noise1(i, 3) - 0.5, r2 = noise1(i, 4) - 0.5;
      const kick = Math.sin(Math.PI * span(p, 0.05, 0.25));
      const idle = open * 0.012;
      const wild = i < ORDER.length ? 0.16 : 0.4;
      const event = i < ORDER.length;
      // each piece leaves at its own moment, by way of somewhere it does not belong
      const go = event ? smooth(clamp((this.sort - noise1(i, 61) * 0.34) / 0.66)) : clamp(this.sort * 2.4 - noise1(i, 61) * 0.6);
      const flat = event ? 1 - go : 1;
      a.uTilt.value.set(
        r1 * (wild * open + 0.7 * kick + 0.25 * hump) * flat + (event ? Math.sin(Math.PI * go) * r2 * 1.6 : 0) + s.tx + Math.sin(t * 0.7 + i) * idle,
        r2 * (wild * open + 0.7 * kick + 0.25 * hump) * flat + s.ty + Math.cos(t * 0.6 + i * 2) * idle,
      );
      a.uLift.value = -kick * 130 + hump * 110 + (through * 14 + s.hover * 34) * flat + (event ? Math.sin(Math.PI * go) * 120 * (noise1(i, 64) - 0.3) : 0);
      const len = c.length() || 1;
      const out = kick * 26 - hump * 12, q = this.pieces[i];
      const loose = this.rise * (1 - go) * Math.min(1, W / 1200);
      let x = c.x + (c.x / len) * out + Math.sin(t * 0.8 + i * 2.1) * 9 * loose, y = c.y + (c.y / len) * out + Math.cos(t * 0.7 + i * 1.3) * 9 * loose;
      if (event) {
        const vx = (noise1(i, 62) - 0.5) * W * 1.25, vy = (noise1(i, 63) - 0.5) * H * 1.25, n = 1 - go;
        x = x * n * n + vx * 2 * n * go + q.to[0] * go * go;
        y = y * n * n + vy * 2 * n * go + q.to[1] * go * go;
        const m = smooth(clamp((go - 0.3) / 0.7));
        a.uMorph.value = m;
        a.uPiv.value.set(q.c[0] + (q.b[0] - q.c[0]) * m, q.c[1] + (q.b[1] - q.c[1]) * m);
        a.uScale.value = 1 + (q.k - 1) * go - Math.sin(Math.PI * go) * 0.22;
        a.uSpin.value = Math.sin(Math.PI * go) * r1 * 2.4;
      } else {
        // plain pieces drop out of the picture
        y += go * go * H * 0.9;
        a.uSpin.value = go * r1 * 5;
        a.uScale.value = 1 - go * 0.5;
        a.uFade.value = go < 1 ? 1 : 0;
      }
      a.uPos.value.set(x, y);
      m.visible = a.uFade.value > 0;
      if (event && this.cards) {
        const v = a.uTilt.value as THREE.Vector2;
        this.onPane?.(i, `perspective(1400px) translateZ(${a.uLift.value.toFixed(1)}px) rotateX(${v.y.toFixed(4)}rad) rotateY(${v.x.toFixed(4)}rad)`);
      }
      a.uP.value = through;
      a.uHover.value = s.hover;
    });
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.shared.uTime.value += dt;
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
    this.meshes.forEach((m) => m.material.dispose());
    this.shared.uDigit.value?.dispose();
    this.shared.uArt.value?.dispose();
    this.shared.uFace.value?.dispose();
    this.quad.dispose();
    this.renderer.dispose();
    release(this.renderer.getContext(), this.renderer.domElement);
  }
}

/** One or two lines, at the given size or as large as the box allows. */
function fitName(c: CanvasRenderingContext2D, name: string, w: number, h: number, family: string, max: number) {
  const words = name.split(" ");
  const options = [[name], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])];
  let best = { lines: options[0], size: 0 };
  c.font = canvasFont(100, family);
  options.forEach((lines) => {
    const wide = Math.max(...lines.map((l) => c.measureText(l).width)) / 100;
    const size = Math.min(max, w / wide, h / (lines.length * 1.08));
    if (size > best.size + 0.5) best = { lines, size };
  });
  return { ...best, size: Math.max(9.5, best.size) };
}
