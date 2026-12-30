export const MAX_PTS = 26;

const common = /* glsl */ `
precision highp float;
uniform vec2 uView, uDHalf, uPtr;
uniform float uDpr, uTime, uNumber, uNumY;
uniform vec3 uInk, uGlass, uPink;
uniform sampler2D uDigit;
vec2 screen() { return (gl_FragCoord.xy / uDpr - uView * .5) * vec2(1., -1.); }
/* x: distance to the number's outline (negative inside), y: coverage */
vec2 digit(vec2 p) {
  p.y -= uNumY;
  vec2 u = p / uDHalf * .5 + .5;
  if (uNumber < .5 || any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) return vec2(70., 0.);
  return texture2D(uDigit, u).rg;
}
`;

export const backVert = /* glsl */ `
void main() { gl_Position = vec4(position.xy * 2., 0., 1.); }
`;
/* What shows in the gaps between the shards: ink, and the number itself. */
export const backFrag = /* glsl */ `
${common}
void main() { gl_FragColor = vec4(mix(uInk, uPink, digit(screen()).y), 1.); }
`;

export const shardVert = /* glsl */ `
uniform vec4 uBox;
uniform vec2 uPiv, uPos, uTilt, uView;
uniform float uLift, uScale, uSpin;
varying vec2 vL;
void main() {
  vec2 l = mix(uBox.xy, uBox.zw, position.xy + .5);
  vL = l;
  vec2 f = (l - uPiv) * uScale;
  vec3 p = vec3(f.x * cos(uSpin) - f.y * sin(uSpin), f.x * sin(uSpin) + f.y * cos(uSpin), 0.);
  p = vec3(p.x * cos(uTilt.x), p.y, -p.x * sin(uTilt.x));
  p = vec3(p.x, p.y * cos(uTilt.y) - p.z * sin(uTilt.y), p.y * sin(uTilt.y) + p.z * cos(uTilt.y));
  float w = 1. - (p.z + uLift) / 1400.;
  vec2 clip = (uPos * w + p.xy) / (uView * .5);
  gl_Position = vec4(clip * vec2(1., -1.), 0., w);
}
`;

/*
 * One shard. It draws the glass, its event, and the number wherever the number covers it.
 *  uP: how far this shard has passed through the number. The glass surfaces along a front that
 *      sweeps from the shard's outer end to the middle. Only at that front, and only where there is
 *      a digit, is anything liquid: the front wobbles, and rings run out from it.
 */
export const shardFrag = /* glsl */ `
${common}
uniform vec2 uPts[${MAX_PTS}];
uniform int uN;
uniform vec2 uC, uTilt, uHub, uPiv, uCard;
uniform float uMorph, uScale, uFade, uWords;
uniform float uP, uInset, uSeed, uHover, uCrack, uReveal, uReach;
uniform sampler2D uArt, uFace;
/* the middle of this piece's card on the view, and px of card per px of piece */
uniform vec3 uTo;
varying vec2 vL;

float hash(vec2 p) { p = fract(p * vec2(127.31, 311.73)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
/* noise without the smoothing: it bends in straight runs and sharp corners, the way glass does */
float facet(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  return f.x > f.y
    ? hash(i) * (1. - f.x) + hash(i + vec2(1., 0.)) * (f.x - f.y) + hash(i + 1.) * f.y
    : hash(i) * (1. - f.y) + hash(i + vec2(0., 1.)) * (f.y - f.x) + hash(i + 1.) * f.x;
}
/* glass never breaks straight: one field bends every crack, so neighbours still fit */
vec2 crooked(vec2 p) {
  return p + clamp(uView.x / 900., .4, 1.) * ((vec2(facet(p / 74.), facet(p / 74. + 17.)) - .5) * 15. + (vec2(facet(p / 19. + 5.), facet(p / 19. + 31.)) - .5) * 3.);
}
/* distance into the shard from its nearest edge (negative outside), and that edge's outward normal */
vec3 edge(vec2 p) {
  float m = 1e9, sg = -1.;
  vec2 g = vec2(0., 1.);
  int j = uN - 1;
  for (int i = 0; i < ${MAX_PTS}; i++) {
    if (i >= uN) break;
    vec2 a = uPts[i], e = uPts[j] - a, w = p - a;
    vec2 k = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-3), 0., 1.);
    float d = dot(k, k);
    if (d < m) { m = d; g = k; }
    bvec3 c = bvec3(p.y >= a.y, p.y < uPts[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) sg = -sg;
    j = i;
  }
  m = sqrt(m);
  return vec3(m * sg, -g / max(m, 1e-3));
}
/* A plain black card with a hairline round it. .ecard in the styles has the same colours. */
vec3 pane(float D) { return mix(vec3(.043, .039, .051), vec3(1.), smoothstep(1.6, .6, D) * (.16 + .84 * uHover)); }
void main() {
  vec2 s = screen();
  vec3 ed = edge(crooked(vL));
  float d = ed.x - uInset;
  if (uMorph > 0.) {
    /* the broken outline straightens into a card */
    vec2 b = vL - uPiv;
    vec2 k = uCard - abs(b);
    float in1 = min(k.x, k.y);
    vec2 n = k.x < k.y ? vec2(1., 0.) : vec2(0., 1.);
    d = mix(d, in1, uMorph);
    ed.yz = normalize(mix(ed.yz, n * sign(b + 1e-4), uMorph) + 1e-4);
  }
  float aa = clamp(fwidth(d), .1, 2.);
  float alpha = clamp(d / aa + .5, 0., 1.);
  if (alpha <= 0.) discard;

  /* ---- passing through the number ---- */
  d *= uScale;
  vec2 dir = normalize(uC + vec2(.01, .02));
  float act = smoothstep(0., .12, uP) * smoothstep(1., .88, uP);
  float wob = noise(vL / 46. + vec2(uSeed * 9., uTime * .35)) + .5 * noise(vL / 19. - vec2(uTime * .5, uSeed * 5.)) - .75;
  float h = mix(-1.9, 1.9, uP) + dot(s, dir) / uReach + wob * .34 * act;
  float near = smoothstep(58., -4., digit(s).x) * act;
  float ring = sin(h * 30. - uTime * 5.) * exp(-abs(h) * 4.2) * near;
  float suck = exp(-h * h * 26.) * near;
  float size = clamp(uReach / 245., .45, 1.2);      /* everything liquid scales with the number */
  vec2 push = (dir * (ring * 17. + suck * 24. * sign(h)) + vec2(-dir.y, dir.x) * wob * suck * 34.) * size;
  float front = max(smoothstep(-.012, .012, h), step(.999, uP));          /* 1: glass is above the number here */

  /* ---- glass ---- */
  vec2 q = vL + push;
  float bevel = clamp(1. - d / 9., 0., 1.);
  float lip = smoothstep(2.4, .8, d);
  vec3 col = uGlass;
  float band = dot(s, vec2(.62, -.78)) / 520. + uTilt.x * 2.4 + uTilt.y * 1.6 + uSeed;
  float f = fract(band);
  col += (smoothstep(.40, .41, f) * smoothstep(.62, .61, f) + .6 * smoothstep(.66, .67, f) * smoothstep(.71, .70, f)) * .035 * uReveal;
  float lamp = exp(-dot(s - uPtr, s - uPtr) / 46000.);
  col += lamp * .06 * uReveal;

  /* the number seen through the glass: broken into pixels */
  vec2 sp = s + push * 1.3 - ed.yz * (bevel * bevel * 14. * size) - uTilt * 40. * size;
  float cell = max(4., 9. * size);
  vec2 g = (floor(sp / cell) + .5) * cell;
  vec2 k = abs(sp - g);
  float px = step(max(k.x, k.y), cell * .39) * smoothstep(.35, .65, digit(g).y);
  float behind = front * px * (.58 + .2 * hash(g));
  col = mix(col, uPink, behind);

  if (uMorph > 0.) col = mix(col, pane(d), smoothstep(.1, .9, uMorph));

  /* the event */
  vec4 art = texture2D(uArt, q / uView + .5);
  col = mix(col, mix(art.rgb, uPink, uHover * art.g), art.a * uReveal * uWords * (1. - smoothstep(.2, .5, uMorph)));
  /* as it becomes a card it takes on the card's own face */
  if (uMorph > .3) {
    vec4 face = texture2D(uFace, (uTo.xy + (vL - uPiv) * uTo.z) / uView + .5);
    col = mix(col, face.rgb, face.a * smoothstep(.35, .65, uMorph));
  }

  /* edges */
  float lit = max(dot(ed.yz, normalize(vec2(-.5, -.86))), 0.);
  float toward = max(dot(ed.yz, normalize(uPtr - s + .01)), 0.) * exp(-length(uPtr - s) / 420.);
  vec3 rim = mix(vec3(1.), uPink, uHover);
  col += rim * (bevel * bevel * (.05 + .16 * lit) + lip * (.18 + .5 * lit + .5 * toward + uHover)) * uReveal * (1. - uMorph);
  /* before the break: a flat pane, with cracks running out from the middle */
  float crack = smoothstep(1.5, .3, abs(ed.x)) * step(length(s - uHub) + wob * 90., uCrack) * step(1., uCrack) * (1. - uReveal);
  col = mix(mix(uInk, col, uReveal), vec3(1.), crack * .85);

  /* the number in front of the glass */
  vec2 dg = digit(s + push * .9);
  float over = dg.y * (1. - front);
  vec3 num = uPink + suck * (.22 + .5 * max(ring, 0.));
  col = mix(col, num, over);
  col = mix(col, vec3(1.), exp(-pow(h * 34., 2.)) * dg.y * act * .9);

  gl_FragColor = vec4(col, alpha * uFade);
}
`;
