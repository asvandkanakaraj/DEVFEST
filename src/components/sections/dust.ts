import { release } from "@/lib/webgl";

/** Draws grains of dust: x, y, brightness and colour (0 white, 1 pink) for each, four numbers a grain. */
export interface Dust {
  resize(W: number, H: number, dpr: number): void;
  draw(data: Float32Array, n: number, size: number): void;
  dispose(): void;
}

const VERT = `attribute vec4 a; uniform vec2 v; uniform float s; varying float d, k;
void main() { d = a.z; k = a.w; gl_Position = vec4(a.x / v.x * 2. - 1., 1. - a.y / v.y * 2., 0., 1.); gl_PointSize = s; }`;
const FRAG = `precision mediump float; uniform vec3 p; varying float d, k;
void main() { float r = length(gl_PointCoord - .5); float o = d * (1. - smoothstep(.36, .5, r)); gl_FragColor = vec4(mix(vec3(1.), p, k) * o, o); }`;

/** On the graphics card where there is one, or else on a plain canvas. */
export function makeDust(cv: HTMLCanvasElement, pink: string): Dust & { fast: boolean } {
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return plain(cv, pink);
  const prog = gl.createProgram()!;
  ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const).forEach(([type, src]) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  });
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer(), a = gl.getAttribLocation(prog, "a");
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const c = parseInt(pink.slice(1), 16);
  gl.uniform3f(gl.getUniformLocation(prog, "p"), (c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
  const view = gl.getUniformLocation(prog, "v"), size = gl.getUniformLocation(prog, "s");
  let dpr = 1;
  return {
    fast: true,
    resize(W, H, d) {
      dpr = d;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(view, W, H);
    },
    draw(data, n, s) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!n) return;
      gl.uniform1f(size, s * dpr);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
    },
    dispose() {
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      release(gl, cv);
    },
  };
}

function plain(cv: HTMLCanvasElement, pink: string): Dust & { fast: boolean } {
  const c = cv.getContext("2d")!;
  return {
    fast: false,
    resize: (_W, _H, d) => c.setTransform(d, 0, 0, d, 0, 0),
    draw(data, n, s) {
      c.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < n * 4; i += 4) {
        c.globalAlpha = data[i + 2];
        c.fillStyle = data[i + 3] ? pink : "#fff";
        c.fillRect(data[i] - s / 2, data[i + 1] - s / 2, s, s);
      }
    },
    dispose() {},
  };
}
