// GLSL for the site. Written for this project: a ribbon of cards bent through space, a floor grid, the card look.

/* The ribbon: every vertex is moved by a function of its world x, so neighbouring cards share one continuous surface.
   The ribbon runs level across the screen (it enters and leaves at the same height, nothing pulls it up or down) and its
   depth follows a profile like a step: a near plateau on the left with a slight hump, a knee (the crease) a little left
   of the middle, then a long ramp that drops away into the distance on the right. uP blends between the flat DOM layout
   (0) and the bent ribbon (1). Depth is in units of half the viewport width. */
export const cardVertex = /* glsl */ `
uniform float uHalfW;   // half the viewport width in px (world units are CSS px at z=0)
uniform float uP;       // ribbon strength 0..1
uniform float uV;       // scroll velocity, -1..1 (the ribbon no longer reacts to it: it must not be pulled)
uniform float uBowl;    // height of the hump on the plateau
uniform float uSwing;   // slope of the ramp (depth lost per unit of x)
uniform float uDiag;    // vertical drift, y per x (0 = level)
uniform float uWring;   // unused: kept so the uniform list stays the same
uniform float uHover;   // 0..1 pointer on this card
uniform float uKnee2At; // where the ramp bends back toward flat (the inward fold)
uniform float uKnee2;   // how sharp that second bend is
uniform float uKneeAt;  // where the crease sits, as a share of half the viewport (negative = left of the middle)
uniform float uKnee;    // how sharp the crease is (smaller = sharper)
varying vec2 vUv;
varying float vS;
varying vec3 vN;
varying vec3 vWorld;
varying float vFold;
varying float vRidge;

float softplus(float x) { return x > 18.0 ? x : log(1.0 + exp(x)); }
float prof(float s) {
  float q = (s + 0.4) / 0.45;
  float hump = uBowl * exp(-q * q);                                    // a gentle swell on the near side
  // two bends: the first turns the ribbon away from the viewer (a ridge that bulges toward us and catches the light), the
  // second turns it back toward flat (a fold that bends inward and collects a shadow), so the drop is an S, not a slide
  float u1 = uKnee * softplus((s - uKneeAt) / uKnee);
  float u2 = uKnee2 * softplus((s - uKnee2At) / uKnee2);
  float ramp = uSwing * (u1 - u2);
  float left = 0.10 * (1.0 - smoothstep(-1.0, -0.4, s));               // the far left sinks back a little
  return uHalfW * (hump - ramp - left);
}

vec3 deform(vec3 w) {
  float s = w.x / uHalfW;
  return vec3(w.x, w.y + uDiag * w.x, prof(s));
}

void main() {
  vUv = uv;
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 bent = deform(w);
  bent.z += uHover * 24.0;

  // the surface normal of the bent ribbon, by finite differences
  float e = 3.0;
  vec3 px = deform(w + vec3(e, 0.0, 0.0)) - deform(w);
  vec3 py = deform(w + vec3(0.0, e, 0.0)) - deform(w);
  vec3 n = normalize(cross(px, py));
  vN = normalize(mix(vec3(0.0, 0.0, 1.0), n, uP));

  // the crease: where the surface turns away from the viewer (a valley) a shadow collects, where it bulges toward the
  // viewer (a ridge) the light catches it
  float s = w.x / uHalfW, d = 0.04;
  float curv = (prof(s + d) - 2.0 * prof(s) + prof(s - d)) / (d * d) / uHalfW;
  vFold = clamp(curv * 0.06, 0.0, 1.0) * uP;
  vRidge = clamp(-curv * 0.03, 0.0, 1.0) * uP;

  vec3 pos = mix(w, bent, uP);
  vWorld = pos;
  vS = s;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}
`;

export const cardFragment = /* glsl */ `
precision highp float;
uniform sampler2D uVideo;
uniform sampler2D uOverlay;
uniform float uHasVideo;
uniform float uVideoAspect;
uniform vec2 uSize;       // card size in px
uniform float uRadius;    // corner radius in px
uniform float uDim;       // 0 = full brightness, 1 = black
uniform float uHover;
uniform float uAlpha;
uniform float uTime;
uniform float uP;         // ribbon strength: the outer-card darkening only applies on the ribbon
uniform float uWhite;     // 0 = the card, 1 = the plain white sheet it turns into
uniform float uOverlayA;  // the label and arrow fade out as the card opens
varying vec2 vUv;
varying float vS;
varying vec3 vN;
varying vec3 vWorld;
varying float vFold;
varying float vRidge;

float roundedBox(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - hs + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 px = (vUv - 0.5) * uSize;
  float d = roundedBox(px, uSize * 0.5, uRadius);
  float mask = 1.0 - smoothstep(-1.0, 1.0, d);
  if (mask < 0.003) discard;

  vec3 col = vec3(0.0);
  if (uHasVideo > 0.5) {
    float cardAspect = uSize.x / uSize.y;
    vec2 uv = vUv;
    if (cardAspect > uVideoAspect) { float k = uVideoAspect / cardAspect; uv.y = (uv.y - 0.5) * k + 0.5; }
    else { float k = cardAspect / uVideoAspect; uv.x = (uv.x - 0.5) * k + 0.5; }
    col = texture2D(uVideo, uv).rgb;
  }
  if (uHasVideo > 0.5) col *= mix(0.62, 1.0, smoothstep(0.0, 0.34, vUv.y));   // a soft dark foot so the label reads
  vec4 ov = texture2D(uOverlay, vUv);
  col = mix(col, ov.rgb, ov.a * uOverlayA);

  // Light on the bent surface, nothing painted on it: the volume comes from how the light falls on the S-shaped ribbon.
  // A soft key light shades every part by the way it faces, a broad satin sheen and a tighter glint ride the bulge that
  // turns toward the light, and the fold that curves away from the viewer collects a shadow.
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float lam = dot(N, L) * 0.5 + 0.5;
  col *= mix(0.72, 1.07, lam);
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.0);
  float spec = pow(nh, 60.0) * 0.30 + pow(nh, 12.0) * 0.07;
  col += vec3(spec) * (0.35 + 0.65 * (1.0 - vFold));
  col *= 1.0 - 0.5 * vFold;
  col += vec3(0.12) * vRidge;                                              // the crease catches the light
  // a thin lit rim along the card edge catches the light too
  col += vec3(smoothstep(-2.5, 0.0, d) * (1.0 - smoothstep(0.0, 1.5, d)) * 0.10);

  float edge = smoothstep(0.55, 1.35, abs(vS));
  col *= 1.0 - edge * 0.38 * uP;                 // the outer cards sit back in the dark
  col *= (1.0 - uDim);
  col *= 1.0 + uHover * 0.07;
  col = mix(col, vec3(1.0), uWhite);
  gl_FragColor = vec4(col, mask * uAlpha);
}
`;

export const floorVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const floorFragment = /* glsl */ `
precision highp float;
uniform float uCell;
uniform float uFade;
uniform float uScroll;
varying vec3 vWorld;

void main() {
  vec2 p = vec2(vWorld.x + uScroll, vWorld.z) / uCell;
  vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  // lines thinner than a pixel fade out instead of shimmering
  float w = max(fwidth(p.x), fwidth(p.y));
  line *= 1.0 - smoothstep(0.35, 0.8, w);
  float dist = -vWorld.z;
  float depthFade = exp(-max(dist, 0.0) / 3600.0);
  float sideFade = 1.0 - smoothstep(2200.0, 5200.0, abs(vWorld.x));
  float a = line * 0.26 * depthFade * sideFade * uFade;
  gl_FragColor = vec4(vec3(1.0), a);
}
`;

/* The water. The simulation keeps two heights per texel (now in r, a step ago in g) and advances the classic ripple
   equation; the pointer adds a small gaussian bump. The last pass reads the slope of the surface. */
export const quadVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const waterSimFragment = /* glsl */ `
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uPos;     // stamp: start of the stroke segment (uv)
uniform vec2 uPos2;    // stamp: end of the stroke segment
uniform float uAmp;
uniform float uRad;
uniform float uAspect;
uniform float uDamp;   // energy kept per step
uniform float uK;      // wave speed squared: lower = slower, shorter-reaching waves
uniform float uVisc;   // how much the dent spreads into the cloth
uniform vec2 uDir;     // unit vector of the pointer's travel (y up)
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uPrev, vUv);
  float lap = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r + texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r
            + texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r + texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r - 4.0 * c.r;
  // a taut cloth, not water: the dent only spreads a little and springs back, it never travels as a wave
  float h = (c.r + uVisc * lap) * uDamp;
  // the pointer's stroke since the last frame, as one soft line
  vec2 pa = vUv - uPos, ba = uPos2 - uPos;
  pa.x *= uAspect; ba.x *= uAspect;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  vec2 d = pa - ba * t;
  // the finger presses to a given depth and holds it there: the dent follows the pointer without piling up
  // The pointer drags the cloth: every frame it adds a soft dent along the stroke. The dents pile up behind the pointer,
  // spread out and fade, so the surface keeps the shape of the path: ridges, valleys, folds that no one drew.
  float al = dot(d, uDir);                                  // the dent is longer along the way the pointer travels, so it is never a circle
  float e2 = al * al / 3.2 + dot(d, d) - al * al;
  h += uAmp * exp(-e2 / (uRad * uRad));
  gl_FragColor = vec4(clamp(h, 0.0, 1.0), c.r, 0.0, 1.0);
}
`;

export const waterPassFragment = /* glsl */ `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uHeight;
uniform vec2 uTexel;
uniform float uStrength;
uniform float uSpec;
uniform float uAberr;
uniform float uShade;
uniform float uLensP;      // 0 = no lens, 1 = the hole fully open
uniform vec2 uLensC;       // centre of the hole (uv)
uniform float uLensR;      // radius of the open hole, in units of the screen height
uniform float uAspect;
uniform float uTime;
uniform float uMood;       // 0 = profile (cool, floating cells), 1 = contact (warm glow)
varying vec2 vUv;
float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float rbox(vec2 p, vec2 hs, float r) { vec2 q = abs(p) - hs + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// what lives inside the hole: a soft glow and a few little cells drifting up (a nod to the spreadsheets it frees you from)
vec3 ambience(vec2 q, float t, float mood) {
  float edge = 1.0 - length(q);
  vec3 glowCol = mix(vec3(0.02, 0.026, 0.04), vec3(0.2, 0.07, 0.016), mood);
  vec3 c = glowCol * smoothstep(-0.1, 1.0, edge) * (0.55 + 0.45 * sin(t * 0.7 + mood * 2.0));
  c += glowCol * 1.4 * smoothstep(0.55, 0.0, length(q - vec2(0.0, -0.95 + 0.1 * sin(t * 0.5)))) * mood;
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float sp = 0.02 + hash11(fi + 1.0) * 0.035;
    vec2 pos = vec2(hash11(fi + 7.0) * 2.0 - 1.0, mod(hash11(fi + 3.0) * 3.0 + t * sp * (1.0 + mood * 0.8), 2.6) - 1.3);
    float sz = 0.035 + hash11(fi + 5.0) * 0.07;
    float a = t * (0.08 + hash11(fi + 9.0) * 0.18) * (hash11(fi + 4.0) > 0.5 ? 1.0 : -1.0) + fi;
    float d = rbox(rot(a) * (q - pos), vec2(sz), sz * 0.3);
    float lineA = (1.0 - smoothstep(0.0, 0.006, abs(d))) * 0.26;
    float fillA = (1.0 - smoothstep(0.0, 0.006, d)) * 0.06;
    c += (lineA + fillA) * mix(vec3(0.8, 0.88, 1.0), vec3(1.0, 0.76, 0.55), mood) * smoothstep(1.0, 0.82, length(q));
  }
  return c;
}
float H(vec2 o) { return texture2D(uHeight, vUv + o * uTexel).r; }
void main() {
  // slope of the surface, read over a couple of texels so it stays smooth
  vec2 g = vec2(H(vec2(1.5, 0.0)) - H(vec2(-1.5, 0.0)), H(vec2(0.0, 1.5)) - H(vec2(0.0, -1.5)))
         + 0.5 * vec2(H(vec2(3.0, 0.0)) - H(vec2(-3.0, 0.0)), H(vec2(0.0, 3.0)) - H(vec2(0.0, -3.0)));
  vec2 wob = -g * uStrength;     // the picture is drawn in toward the dent: the cloth gathers
  vec3 col;
  float mask = 1.0, dimOut = 1.0;
  vec3 inside = vec3(0.0);
  if (uLensP > 0.001) {
    // The ring is made only of the picture. The band just outside the hole shows what the hole is hiding (the middle of
    // the screen), squeezed and wrapped all the way round the rim, and at the band's outer edge the sample position
    // stops moving, so it smears out across the rim. Nothing is painted on top: the ring is bright where the picture
    // behind the hole is, and it goes all the way round because that picture is there at every angle.
    vec2 d = (vUv - uLensC) * vec2(uAspect, 1.0);
    float r = length(d), R = uLensR * uLensP;
    vec2 dir = d / max(r, 1e-5);
    float x = max(r - R, 0.0) / max(R, 1e-4);
    // One smooth pull that fades away on its own, so there is no edge anywhere that could show as a halo:
    // at the rim the picture is taken from deep inside the hole (what it hides), and moving outwards the source
    // radius catches up with the screen radius, squeezing the picture into the rim. On top of that the picture is
    // wound round the hole (spaghettification), more and more the nearer the rim, so shapes become long threads.
    float swirl = 2.2 * uLensP * exp(-x * 4.2);
    vec3 src = vec3(0.0);
    for (int c = 0; c < 3; c++) {
      float dsp = 1.0 + (float(c) - 1.0) * 0.07;           // each colour bends a little differently
      vec2 dr = rot(swirl * (1.0 + (float(c) - 1.0) * 0.06)) * dir;
      float acc = 0.0;
      for (int k = -1; k <= 1; k++) {                      // three taps along the radius so the squeezed picture does not sparkle
        float rk = max(r + float(k) * 0.012 * R, R), xk = (rk - R) / max(R, 1e-4);
        float rs = rk - 0.72 * R * dsp * exp(-xk * 5.0);
        vec3 s = texture2D(uScene, uLensC + dr * rs / vec2(uAspect, 1.0) + wob).rgb;
        acc += c == 0 ? s.r : (c == 1 ? s.g : s.b);
      }
      src[c] = acc / 3.0;
    }
    col = src;
    mask = smoothstep(R - 0.003, R + 0.003, r);                        // the hole itself is a true circle
    dimOut = 1.0 - 0.28 * uLensP * smoothstep(R, R * 2.2, r);     // the rest of the scene recedes only a little
    if (r < R + 0.01) inside = ambience(d / max(R, 1e-4), uTime, uMood) * uLensP;
  } else {
    vec2 uv = vUv + wob;
    col.r = texture2D(uScene, uv + wob * uAberr).r;
    col.g = texture2D(uScene, uv).g;
    col.b = texture2D(uScene, uv - wob * uAberr).b;
  }
  // The dent is lit like a fabric pressed by a finger: the wall that turns toward the light brightens, the opposite wall
  // darkens, and the bottom of the dent is a little shaded. (h is how deep the cloth is pressed.)
  vec3 L = normalize(vec3(-0.5, 0.6, 0.62));
  vec3 n = normalize(vec3(g * 1.1, 1.0));
  float shade = dot(n, L) - L.z;
  col *= 1.0 + shade * 0.9 * uShade;
  vec3 Hh = normalize(L + vec3(0.0, 0.0, 1.0));
  col += vec3(pow(max(dot(n, Hh), 0.0), 18.0) - pow(Hh.z, 18.0)) * uSpec;
  col = col * mask * dimOut + inside * (1.0 - mask);
  gl_FragColor = vec4(col, 1.0);
}
`;

/* Pictures and videos inside the open sheet: flat planes laid over their DOM placeholders, clipped to the sheet. */
export const mediaVertex = /* glsl */ `
varying vec2 vUv;
varying vec2 vWorld;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const mediaFragment = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform float uHasTex;
uniform float uTexAspect;
uniform vec2 uSize;
uniform float uRadius;
uniform vec4 uClip;      // sheet rectangle in world units: xmin, ymin, xmax, ymax
uniform float uAlpha;
varying vec2 vUv;
varying vec2 vWorld;
float roundedBox(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - hs + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  if (vWorld.x < uClip.x || vWorld.y < uClip.y || vWorld.x > uClip.z || vWorld.y > uClip.w) discard;
  vec2 px = (vUv - 0.5) * uSize;
  float mask = 1.0 - smoothstep(-1.0, 1.0, roundedBox(px, uSize * 0.5, uRadius));
  vec3 col = vec3(0.93);
  if (uHasTex > 0.5) {
    float ca = uSize.x / uSize.y;
    vec2 uv = vUv;
    if (ca > uTexAspect) { uv.y = (uv.y - 0.5) * (uTexAspect / ca) + 0.5; } else { uv.x = (uv.x - 0.5) * (ca / uTexAspect) + 0.5; }
    col = texture2D(uTex, uv).rgb;
  }
  gl_FragColor = vec4(col, mask * uAlpha);
}
`;
