export const MAX_PTS = 26;

const common = /* glsl */ `
precision highp float;
uniform vec2 uView, uDHalf, uPtr;
uniform float uDpr, uTime, uNumber, uNumY, uAmb;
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
/* What the polished edges of the panes catch: slow white strips of light in a black room. blur is in px, so frosted glass
 * can look it up softly without a second pass. */
vec3 beyond(vec2 p, float blur) {
  vec3 c = uInk;
  float x = p.x / uView.x * 6.2832, H = uView.y;
  for (int i = 0; i < 4; i++) {
    float a = float(i);
    float ph = uTime * (.22 + .05 * a) + a * 2.1;
    float y = H * (-.36 + .24 * a) + sin(x * (.55 + .16 * a) + ph) * H * .17 + sin(x * 1.6 - ph * .8 + a) * H * .045;
    float slope = (cos(x * (.55 + .16 * a) + ph) * H * .17 * (.55 + .16 * a) + cos(x * 1.6 - ph * .8 + a) * H * .072) * 6.2832 / uView.x;
    float d = abs(p.y - y) / sqrt(1. + slope * slope);
    float w = i == 1 ? 2.2 : 3.5 + 2.5 * a;
    float core = exp(-d * d / ((w + blur) * (w + blur))) * w / (w + blur * .55);
    float halo = exp(-d / (H * .085 + blur)) * .2;
    c += vec3(core + halo);
  }
  return mix(uInk, c, uAmb);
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
uniform sampler2D uArt;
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
/*
 * A thick, polished pane. b: place on the pane from its middle, D: px in from its edge, n: the
 * way out over that edge. The rounded edge acts as a lens: it bends what is behind it, each colour
 * by its own amount, and catches the light; the flat middle is lightly frosted.
 */
vec3 pane(vec2 s, vec2 b, float D, vec2 n) {
  float px = clamp(uView.x / 1440., .45, 1.25);
  /* a flat bevel all round, cut like crystal: each side is one facet with its own light */
  float w = 13. * px;
  float e = smoothstep(w + .7, w - .7, D);
  vec2 off = -n * e * 46. * px - b * uScale * .07 + uTilt.xy * vec2(90., -90.);
  float soft = mix(15., 5., e);
  vec3 col = vec3(beyond(s + off * .84, soft).r, beyond(s + off, soft).g, beyond(s + off * 1.18, soft).b);
  /* the middle stays black; only the bent edge shows the strips */
  col = mix(uInk, col, .55 * e) + vec3(.022, .021, .024);
  /* a window's soft reflection across the upper left, sliding as the pane turns */
  vec2 q = b / uCard + uTilt * vec2(2.6, 2.6);
  col += .1 * smoothstep(1.5, .1, length(q - vec2(-.75, -1.25))) * (1. - .5 * e);
  col += .03 * smoothstep(1.1, .0, length(q - vec2(.9, 1.2)));
  /* now and then a glint crosses the pane, each at its own time */
  float g = fract(uTime / 7. + uSeed) * 7.;
  float run = (b.x + b.y * .55) / uCard.x - mix(-2.2, 2.2, clamp(g / 1.5, 0., 1.));
  col += (.13 * exp(-run * run * 14.) + .1 * exp(-pow(run - .32, 2.) * 160.)) * step(g, 1.5);
  /* rim */
  float key = max(dot(n, normalize(vec2(-.55, -.83))), 0.), back = max(dot(n, normalize(vec2(.55, .83))), 0.);
  float lip = smoothstep(2.6 * px, .5, D);
  float groove = smoothstep(1.6 * px, .3, abs(D - w));
  col += vec3(1.) * (e * (.05 + .26 * key * key + .1 * back) + groove * .16 + lip * (.2 + .6 * key * key + .3 * back));
  /* two sparks chase each other round the cut */
  float turn = atan(b.y / uCard.y, b.x / uCard.x) / 6.2832;
  float lap = fract((turn - uTime * .09 + uSeed) * 2.);
  col += vec3(1.) * (e * .5 + lip * .6) * exp(-(1. - lap) * 9.) * smoothstep(1., .9, lap);
  /* the pointer is a small lamp */
  vec2 to = uPtr - s;
  float r2 = dot(to, to);
  col += vec3(1.) * (exp(-r2 / 17000.) * .16 + lip * exp(-r2 / 60000.) * .9);
  /* chosen: the pane fills with light, its edges stay glass */
  return mix(col, vec3(.985, .975, .985) - .05 * smoothstep(.0, 1., length(q) * .6), uHover * (1. - e * .22));
}
void main() {
  vec2 s = screen();
  vec3 ed = edge(crooked(vL));
  float d = ed.x - uInset;
  if (uMorph > 0.) {
    /* the broken outline straightens into a card */
    vec2 b = vL - uPiv;
    /* square, with two opposite corners cut off; .ecard__in in the styles has the same cut */
    vec2 k = uCard - abs(b);
    float in1 = min(k.x, k.y);
    vec2 n = k.x < k.y ? vec2(1., 0.) : vec2(0., 1.);
    float slant = b.x * b.y > 0. ? (k.x + k.y - min(uCard.x, uCard.y) * .3) * .7071 : 1e4;
    if (slant < in1) { in1 = slant; n = vec2(.7071); }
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

  if (uMorph > 0.) col = mix(col, pane(s, vL - uPiv, d, ed.yz), smoothstep(.1, .9, uMorph));

  /* the event */
  vec4 art = texture2D(uArt, q / uView + .5);
  col = mix(col, mix(art.rgb, uPink, uHover * art.g), art.a * uReveal * uWords);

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
