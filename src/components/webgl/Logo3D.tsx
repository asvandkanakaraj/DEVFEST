"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { release } from "@/lib/webgl";

const LW = 1248, LH = 535;
/** Room around the logo for its sides and its swing, as a share of the logo's size. */
const PAD = 0.12;

const VERT = "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }";
/*
 * The logo as a solid. Every pixel sends a ray through a slab whose cross-section is the logo's own
 * outline: what the ray meets on the front is the artwork, what it meets deeper in is a side wall,
 * in the maroon of the printed shadow.
 */
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uFace;
uniform vec2 uRes, uTurn;
const vec2 L = vec2(${LW}., ${LH}.);
const float DEPTH = 84.;
const float CAM = 2300.;
const int N = 56;
vec4 face(vec2 q) {
  vec2 uv = q / L + .5;
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return vec4(0.);
  return texture2D(uFace, uv);
}
void main() {
  vec2 p = (gl_FragCoord.xy / uRes - .5) * L * ${(1 + PAD * 2).toFixed(2)};
  float a = cos(uTurn.x), b = sin(uTurn.x), c = cos(uTurn.y), d = sin(uTurn.y);
  mat3 back = mat3(a, b * d, -b * c, 0., c, d, b, -a * d, a * c);
  vec3 o = back * vec3(0., 0., CAM), r = back * normalize(vec3(p, -CAM));
  vec3 col = vec3(0.);
  float acc = 0.;
  for (int i = 0; i < N; i++) {
    float k = float(i) / float(N - 1);
    vec2 q = o.xy + r.xy * ((DEPTH * (.5 - k) - o.z) / r.z);
    vec4 s = face(q);
    float w = smoothstep(.3, .7, s.a) * (1. - acc);
    if (w > .002) {
      vec3 tint = s.rgb;
      if (i > 0) {
        vec2 n = vec2(face(q + vec2(3., 0.)).a - face(q - vec2(3., 0.)).a, face(q + vec2(0., 3.)).a - face(q - vec2(0., 3.)).a);
        tint = vec3(.47, .05, .27) * (1.12 - .5 * k) * (.92 - .3 * dot(n / max(length(n), .2), vec2(-.35, .8)));
      }
      col += tint * w;
      acc += w;
    }
    if (acc > .985) break;
  }
  gl_FragColor = vec4(col, acc);
}
`;

/** Sits over the flat logo and takes its place once it is drawing. */
export function Logo3D({ onReady }: { onReady: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const cv = ref.current;
    const gl = cv?.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!cv || !gl) return;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer(), tex = gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(prog, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes"), uTurn = gl.getUniformLocation(prog, "uTurn");

    let gone = false, raf = 0, last = 0, t = 0, loaded = false, seen = true;
    let tx = 0, ty = 0, px = 0, py = 0;
    const draw = () => {
      // it swings in from the side, then never quite stops
      const k = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.5), 4);
      const yaw = reduced ? -0.3 : -1.35 * (1 - k) + (Math.sin(t * 0.75 + 3.6) * 0.34 + tx * 0.24) * k;
      const pitch = reduced ? 0.12 : (Math.sin(t * 0.55 + 1) * 0.13 - ty * 0.16) * k;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform2f(uTurn, yaw, pitch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const e = 1 - Math.exp(-dt * 4);
      tx += (px - tx) * e;
      ty += (py - ty) * e;
      draw();
      raf = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!loaded || gone) return;
      if (reduced) return draw();
      if (!seen) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / innerWidth) * 2 - 1;
      py = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", move, { passive: true });
    const ro = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2) * (cv.clientWidth < 700 ? 1.25 : 1);
      cv.width = Math.round(cv.clientWidth * d);
      cv.height = Math.round(cv.clientHeight * d);
      if (loaded) draw();
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    io.observe(cv);
    const img = new Image();
    img.onload = () => {
      if (gone) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      loaded = true;
      run();
      onReady();
    };
    img.src = "/devfest/brand/devfest-face.webp";
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      ro.disconnect();
      io.disconnect();
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      release(gl, cv);
    };
    // onReady only sets a flag
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  return <canvas ref={ref} className="logo3d" aria-hidden />;
}
