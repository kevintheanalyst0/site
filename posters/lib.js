// Tiny toolkit for the animated posters: one canvas, time in seconds, everything a pure function of t.
export const W = 1280, H = 842;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3), out5: (k) => 1 - Math.pow(1 - k, 5),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), in: (k) => k * k * k,
};
export const mixColor = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(",")})`;

export function font(size, weight = 500) { return `${weight} ${size}px "Hanken Grotesk", system-ui, sans-serif`; }
/** Draw text with optional letter spacing, alpha, clipping reveal (0..1 of the line height, sliding up). */
export const flags = { inherit: false };   // when true, text honours a globalAlpha set around it (the cards that reuse older drawing code)
export function text(g, str, x, y, { size = 40, weight = 500, color = "#fff", align = "left", alpha = 1, track = 0, reveal = 1, rise = 0.55 } = {}) {
  const base = flags.inherit ? g.globalAlpha : 1;
  alpha *= base;
  if (alpha <= 0 || reveal <= 0) return;
  g.save();
  g.font = font(size, weight); g.textBaseline = "alphabetic"; g.fillStyle = color; g.globalAlpha = alpha;
  if (track) g.letterSpacing = `${track}px`;
  const w = g.measureText(str).width;
  const x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  if (reveal < 1) { g.beginPath(); g.rect(x0 - 6, y - size * 1.05, w + 12, size * 1.35); g.clip(); g.translate(0, (1 - reveal) * size * rise); }
  g.fillText(str, x0, y);
  g.restore();
  return w;
}
export function measure(g, str, size, weight = 500, track = 0) { g.save(); g.font = font(size, weight); if (track) g.letterSpacing = `${track}px`; const w = g.measureText(str).width; g.restore(); return w; }
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function fmt(n) { return Math.round(n).toLocaleString("en-US"); }

// ---- drawing helpers for the illustrated posters ----
/** A repeatable pseudo-random number in 0..1 for the integer i (no state, so every frame is a pure function of t). */
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
/** An envelope centred on x, y; flap 0 = closed, 1 = open. */
export function envelope(g, x, y, w, h, { body = "#fff", line = "rgba(0,0,0,.18)", flap = 0, accent = null } = {}) {
  g.save(); g.translate(x, y);
  rrect(g, -w / 2, -h / 2, w, h, h * 0.14); g.fillStyle = body; g.fill(); g.strokeStyle = line; g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.moveTo(-w / 2 + 3, -h / 2 + 3); g.lineTo(0, lerp(h * 0.12, -h * 0.34, flap)); g.lineTo(w / 2 - 3, -h / 2 + 3); g.strokeStyle = accent || line; g.lineWidth = accent ? 3 : 1.5; g.stroke();
  g.restore();
}
/** A paper plane pointing along angle `ang` (radians), size s. */
export function plane(g, x, y, s, ang, color = "#fff", shade = "rgba(0,0,0,.18)") {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.9, -s * 0.62); g.lineTo(-s * 0.45, 0); g.lineTo(-s * 0.9, s * 0.62); g.closePath(); g.fillStyle = color; g.fill();
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.45, 0); g.lineTo(-s * 0.9, s * 0.62); g.closePath(); g.fillStyle = shade; g.fill();
  g.restore();
}
/** A check mark centred on x, y, drawn k (0..1) of the way. */
export function check(g, x, y, s, k, color = "#fff", width = 5) {
  if (k <= 0) return;
  const p = [[-s * 0.5, 0], [-s * 0.12, s * 0.38], [s * 0.55, -s * 0.42]];
  g.save(); g.translate(x, y); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...p[0]);
  const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), run = k * (l1 + l2);
  if (run <= l1) g.lineTo(lerp(p[0][0], p[1][0], run / l1), lerp(p[0][1], p[1][1], run / l1));
  else { g.lineTo(...p[1]); const f = (run - l1) / l2; g.lineTo(lerp(p[1][0], p[2][0], f), lerp(p[1][1], p[2][1], f)); }
  g.stroke(); g.restore();
}

/**
 * The first half of a "pain, then the answer" card: a few lines say what is done by hand today, each is struck out one after the
 * other, and they slide up and fade (t in seconds, 0 to about 4.5). Same timing as the "Se arma solo" card.
 */
export function painPhase(g, t, { eyebrow, lines, ink = "#fff", accent = "#ff5a1f", mute = "rgba(255,255,255,.4)" }) {
  const out = ease.in(seg(t, 3.95, 4.45));
  if (out >= 1) return;
  text(g, eyebrow, 76, 70, { size: 20, weight: 600, color: mute, track: 3, alpha: ease.out(seg(t, 0.1, 0.7)) * (1 - out) });
  lines.forEach((l, i) => {
    const k = ease.out5(seg(t, 0.15 + i * 0.16, 0.95 + i * 0.16)), y = 205 + i * 128 - out * 170;
    text(g, l, 76, y, { size: 124, weight: 500, color: ink, reveal: k, alpha: 1 - out, track: -3 });
    const strike = ease.inOut(seg(t, 2.9 + i * 0.28, 3.5 + i * 0.28));
    if (strike > 0) {
      const w = measure(g, l, 124, 500, -3);
      g.save(); g.globalAlpha = 1 - out; g.strokeStyle = accent; g.lineWidth = 9; g.lineCap = "round";
      g.beginPath(); g.moveTo(80, y - 44); g.lineTo(80 + w * strike, y - 44); g.stroke(); g.restore();
    }
  });
}
