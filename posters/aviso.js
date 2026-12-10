// "Que nada se te venza": a month on the wall. The date that expires is circled in red; the day marker walks through the month, and
// seven days before the circle a golden bell rings and an envelope pops out: you were told in time, so the circle ends with a check.
import { W, H, seg, ease, text, measure, rrect, lerp, disc, envelope, check, clamp } from "./lib.js";
export const DURATION = 9;
const BG = "#dbe7f3", RED = "#e5352b", BLUE = "#1e6fe0", ORANGE = "#ff8a1f", GREEN = "#1f9d55", INK = "#17202b";

// November 2026 starts on a Sunday
const CAL = { x: 96, y: 118, w: 640, h: 620 }, GX = CAL.x + 36, GW = (CAL.w - 72) / 7, GY = CAL.y + 218, GH = 70;
const cell = (day) => { const i = day - 1; return { cx: GX + (i % 7) * GW + GW / 2, cy: GY + Math.floor(i / 7) * GH + GH / 2 }; };
const EXPIRY = 15, WARN = 8, STEP = 0.36, T_WALK = 1.7;
const dayAt = (t) => clamp(1 + Math.floor((t - T_WALK) / STEP), 1, EXPIRY);   // the marker's day
const tWarn = T_WALK + (WARN - 1) * STEP;                                      // the marker lands on day 8
const tEnd = T_WALK + (EXPIRY - 1) * STEP;

function bell(g, x, y, s, swing, clapper) {
  g.save(); g.translate(x, y); g.rotate(swing);
  g.shadowColor = "rgba(23,32,43,.28)"; g.shadowBlur = 28; g.shadowOffsetY = 14;
  const grad = g.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
  grad.addColorStop(0, "#ffd966"); grad.addColorStop(0.55, "#f7b423"); grad.addColorStop(1, "#d98a0a");
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(s * 0.34, 0, s * 0.44, s * 0.34, s * 0.44, s * 0.66);
  g.bezierCurveTo(s * 0.44, s * 0.98, s * 0.52, s * 1.14, s * 0.66, s * 1.3);
  g.lineTo(-s * 0.66, s * 1.3);
  g.bezierCurveTo(-s * 0.52, s * 1.14, -s * 0.44, s * 0.98, -s * 0.44, s * 0.66);
  g.bezierCurveTo(-s * 0.44, s * 0.34, -s * 0.34, 0, 0, 0); g.closePath(); g.fillStyle = grad; g.fill();
  g.shadowColor = "transparent";
  rrect(g, -s * 0.7, s * 1.24, s * 1.4, s * 0.13, s * 0.065); g.fillStyle = "#c97d06"; g.fill();
  g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.ellipse(-s * 0.2, s * 0.58, s * 0.07, s * 0.3, 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b86e00"; disc(g, 0, -s * 0.05, s * 0.07); g.fill();
  g.fillStyle = "#8a5200"; disc(g, clapper * s * 0.2, s * 1.44, s * 0.12); g.fill();
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, 8.3, 8.85)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const soft = g.createRadialGradient(420, 420, 80, 420, 420, 900); soft.addColorStop(0, "rgba(255,255,255,.55)"); soft.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = soft; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = A;

  // the headline, like the other cards
  text(g, "Avisos", 76, 172, { size: 118, weight: 500, color: INK, reveal: ease.out5(seg(t, 0.15, 0.95)), track: -3 });
  const hw = measure(g, "Avisos ", 118, 500, -3);
  text(g, "automáticos.", 76 + hw, 172, { size: 118, weight: 500, color: RED, reveal: ease.out5(seg(t, 0.3, 1.1)), track: -3 });

  // the scene sits below it
  g.save(); g.translate(200, 176); g.scale(0.8, 0.8);

  // the calendar page
  const rise = ease.out5(seg(t, 0.1, 0.9)), cy0 = (1 - rise) * 60;
  g.save(); g.translate(0, cy0);
  g.shadowColor = "rgba(23,32,43,.25)"; g.shadowBlur = 50; g.shadowOffsetY = 24;
  rrect(g, CAL.x, CAL.y, CAL.w, CAL.h, 40); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent";
  g.save(); rrect(g, CAL.x, CAL.y, CAL.w, CAL.h, 40); g.clip(); g.fillStyle = RED; g.fillRect(CAL.x, CAL.y, CAL.w, 112); g.restore();
  text(g, "NOVIEMBRE", CAL.x + 44, CAL.y + 72, { size: 44, weight: 700, color: "#fff", track: 5 });
  text(g, "2026", CAL.x + CAL.w - 44, CAL.y + 72, { size: 38, weight: 500, color: "rgba(255,255,255,.8)", align: "right" });
  for (const bx of [CAL.x + 150, CAL.x + CAL.w - 150]) { rrect(g, bx - 11, CAL.y - 26, 22, 66, 11); g.fillStyle = "#2a3441"; g.fill(); rrect(g, bx - 5, CAL.y - 20, 10, 40, 5); g.fillStyle = "rgba(255,255,255,.18)"; g.fill(); }
  "DLMMJVS".split("").forEach((d, i) => text(g, d, GX + i * GW + GW / 2, CAL.y + 168, { size: 24, weight: 600, color: "rgba(23,32,43,.38)", align: "center" }));

  const today = t < T_WALK ? 0 : dayAt(t);
  // today's marker, moving from day to day with a little spring
  if (today > 0) {
    const prev = Math.max(1, today - 1), k = ease.out5(seg(t, T_WALK + (today - 1) * STEP, T_WALK + (today - 1) * STEP + 0.22));
    const a = cell(prev), b = cell(today), x = lerp(a.cx, b.cx, k), y = lerp(a.cy, b.cy, k);
    const warn = today >= WARN, done = today >= EXPIRY;
    g.save(); g.shadowColor = warn ? "rgba(255,138,31,.55)" : "rgba(30,111,224,.5)"; g.shadowBlur = 22;
    rrect(g, x - 33, y - 31, 66, 62, 18); g.fillStyle = done ? GREEN : warn ? ORANGE : BLUE; g.fill(); g.restore();
  }
  for (let d = 1; d <= 30; d++) {
    const { cx, cy } = cell(d), passed = today > d, here = d === today;
    const num = String(d);
    text(g, num, cx, cy + 10, { size: 29, weight: here || d === EXPIRY ? 700 : 500, color: here ? "#fff" : d === EXPIRY ? RED : passed ? "rgba(23,32,43,.28)" : INK, align: "center" });
    if (passed && d !== EXPIRY) { g.save(); g.strokeStyle = "rgba(23,32,43,.16)"; g.lineWidth = 2.5; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - 16, cy + 22); g.lineTo(cx + 16, cy - 8); g.stroke(); g.restore(); }
  }

  // the red marker circle round the expiry date, drawn like by hand
  const ring = ease.inOut(seg(t, 0.9, 1.6)), e = cell(EXPIRY);
  if (ring > 0) {
    g.save(); g.strokeStyle = RED; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= 80 * ring; i++) { const a = -Math.PI * 0.62 + (i / 80) * Math.PI * 2.18, wob = 1 + 0.045 * Math.sin(i * 0.31); g.lineTo(e.cx + Math.cos(a) * 44 * wob, e.cy + Math.sin(a) * 40 * wob - 2); }
    g.stroke(); g.restore();
  }
  // day 8: seven days before
  const w8 = cell(WARN), k8 = seg(t, tWarn, tWarn + 0.5);
  if (k8 > 0) {
    const rip = seg(t, tWarn, tWarn + 0.9);
    if (rip < 1) { g.strokeStyle = `rgba(255,138,31,${(1 - rip) * 0.8})`; g.lineWidth = 5 * (1 - rip) + 1; rrect(g, w8.cx - 33 - rip * 30, w8.cy - 31 - rip * 30, 66 + rip * 60, 62 + rip * 60, 18 + rip * 20); g.stroke(); }
  }
  // a legend at the foot of the page
  const lg = ease.out(seg(t, 1.2, 1.8)), ly = CAL.y + CAL.h - 40;
  g.save(); g.globalAlpha *= lg;
  g.strokeStyle = RED; g.lineWidth = 4; disc(g, CAL.x + 58, ly - 8, 11); g.stroke(); text(g, "Vence", CAL.x + 80, ly, { size: 22, weight: 600, color: "rgba(23,32,43,.6)" });
  rrect(g, CAL.x + 214, ly - 21, 22, 22, 7); g.fillStyle = ORANGE; g.fill(); text(g, "Te avisamos 7 días antes", CAL.x + 246, ly, { size: 22, weight: 600, color: "rgba(23,32,43,.6)" });
  g.restore();
  // the check on the circle: told in time
  const ck = ease.out5(seg(t, tEnd + 0.1, tEnd + 0.6));
  if (ck > 0) { g.save(); g.translate(e.cx + 46, e.cy - 40); g.scale(ck, ck); disc(g, 0, 0, 20); g.fillStyle = GREEN; g.fill(); check(g, 0, 1, 18, ease.out(seg(ck, 0.3, 1)), "#fff", 4.5); g.restore(); }
  g.restore();

  // the bell rings when the marker reaches day 8, then the envelope comes out
  const bx = 1000, by = 210, s = 190, on = t - tWarn;
  const bellIn = ease.out5(seg(t, 0.5, 1.3));
  const swing = on > 0 ? Math.sin(on * 15) * 0.42 * Math.exp(-on * 1.5) : Math.sin(t * 1.3) * 0.03;
  g.save(); g.globalAlpha *= bellIn; g.translate(0, (1 - bellIn) * -40);
  if (on > 0 && on < 1.6) for (let i = 0; i < 3; i++) {
    const k = seg(on, i * 0.2, i * 0.2 + 0.9); if (k <= 0 || k >= 1) continue;
    for (const dir of [-1, 1]) { g.save(); g.strokeStyle = `rgba(255,138,31,${(1 - k) * 0.75})`; g.lineWidth = 6 * (1 - k) + 1.5; g.lineCap = "round"; g.beginPath(); g.arc(bx, by + s * 0.75, s * (0.95 + k * 0.5), dir < 0 ? Math.PI * 0.82 : -Math.PI * 0.18, dir < 0 ? Math.PI * 1.18 : Math.PI * 0.18); g.stroke(); g.restore(); }
  }
  g.fillStyle = "rgba(23,32,43,.07)"; g.beginPath(); g.ellipse(bx, by + s * 1.95, s * 0.6, s * 0.07, 0, 0, Math.PI * 2); g.fill();
  bell(g, bx, by, s, swing, on > 0 ? Math.sin(on * 15 + 1.3) * Math.exp(-on * 1.5) : 0);
  g.restore();
  const env = ease.out5(seg(t, tWarn + 0.45, tWarn + 1.15));
  if (env > 0) {
    const ex = bx, ey = 640 - (1 - env) * 90 + Math.sin(t * 2.2) * 4;
    g.save(); g.globalAlpha *= env; g.translate(ex, ey); g.scale(0.7 + 0.3 * env, 0.7 + 0.3 * env);
    g.shadowColor = "rgba(23,32,43,.3)"; g.shadowBlur = 30; g.shadowOffsetY = 14;
    envelope(g, 0, 0, 230, 156, { body: "#fff", line: "rgba(23,32,43,.14)", flap: 0.15, accent: "rgba(23,32,43,.28)" });
    g.shadowColor = "transparent"; g.fillStyle = RED; disc(g, 100, -62, 27); g.fill();
    text(g, "1", 100, -52, { size: 34, weight: 700, color: "#fff", align: "center" });
    g.restore();
  }
  g.restore();
  g.restore();
}
