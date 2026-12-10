// "Que el banco cuadre": a balance. In one pan, what the bank says (coins); in the other, what you recorded (receipts). Each bank line
// drops in and tips the beam, its matching record drops in the other pan and brings it level again. When all of them have, the beam rests
// level and a check appears; two things stay out for review. Navy palette, metal, glass, soft light and grain.
import { W, H, seg, ease, text, measure, rrect, lerp, rnd, rgb, mix, disc, check, clamp } from "./lib.js";
export const DURATION = 10;
const BG = "#0a1830", GREEN = [52, 199, 89], AMBER = [255, 176, 32], RED = [255, 69, 52];
const PX = 880, PY = 320, ARM = 232, DROP = 185, N = 5, T0 = 1.5, STEP = 0.8, FALL = 0.5, K = 0.075;
const bankLand = (i) => T0 + i * STEP + FALL, recLand = (i) => bankLand(i) + 0.42;
const T_DONE = recLand(N - 1) + 0.5, T_OUT = 9.3;
const step = (tau) => (tau <= 0 ? 0 : 1 - Math.exp(-5 * tau) * Math.cos(11 * tau));      // a spring: the beam overshoots, then settles
const theta = (t) => { let a = 0; for (let i = 0; i < N; i++) a += -K * step(t - bankLand(i)) + K * step(t - recLand(i)); return a; };

function metal(g, x0, y0, x1, y1) { const m = g.createLinearGradient(x0, y0, x1, y1); m.addColorStop(0, "#fbfcfd"); m.addColorStop(0.35, "#b4bac5"); m.addColorStop(0.6, "#eef0f3"); m.addColorStop(1, "#7d8492"); return m; }

function coin(g, x, y) {          // a coin lying flat, seen a little from above
  g.save(); g.translate(x, y);
  g.fillStyle = "#6f85a8"; g.beginPath(); g.ellipse(0, 7, 38, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#6f85a8"; g.fillRect(-38, -1, 76, 8);
  const top = g.createLinearGradient(-38, -12, 38, 12); top.addColorStop(0, "#ffffff"); top.addColorStop(1, "#b9c8e0");
  g.fillStyle = top; g.beginPath(); g.ellipse(0, -1, 38, 12, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(10,24,48,.35)"; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -1, 27, 8, 0, 0, Math.PI * 2); g.stroke();
  text(g, "$", 0, 4, { size: 15, weight: 800, color: "rgba(10,24,48,.65)", align: "center" });
  g.restore();
}
function receipt(g, x, y, a, matched) {      // a paper record standing in the pan
  g.save(); g.translate(x, y); g.rotate(a);
  g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = "#fdfaf3"; g.beginPath(); g.moveTo(-28, -44); g.lineTo(28, -44); g.lineTo(28, 38); for (let k = 0; k < 6; k++) g.lineTo(28 - (k + 0.5) * (56 / 6), k % 2 ? 38 : 31); g.lineTo(-28, 38); g.closePath(); g.fill(); g.shadowColor = "transparent";
  g.fillStyle = "rgba(42,31,26,.16)"; g.fillRect(-18, -32, 30, 5); g.fillRect(-18, -20, 36, 5); g.fillRect(-18, -8, 24, 5);
  if (matched) { disc(g, 12, 18, 11); g.fillStyle = rgb(GREEN); g.fill(); check(g, 12, 19, 12, 1, "#fff", 3.2); }
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, T_OUT, T_OUT + 0.55)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[PX, 430, 760, "rgba(46,96,190,.38)"], [120, 40, 640, "rgba(150,190,255,.10)"]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.fillStyle = "rgba(200,220,255,.035)"; for (let i = 0; i < 1500; i++) g.fillRect(rnd(i) * W, rnd(i + 5000) * H, 1.6, 1.6);
  g.save(); g.globalAlpha = A;

  text(g, "BANCO CONTRA TUS COBROS", 76, 76, { size: 20, weight: 600, color: "rgba(255,255,255,.42)", track: 3, alpha: ease.out(seg(t, 0.1, 0.7)) });
  text(g, "¿Cuadró", 76, 205, { size: 124, weight: 500, color: "#fff", reveal: ease.out5(seg(t, 0.2, 1.0)), track: -3 });
  text(g, "el banco?", 76, 330, { size: 124, weight: 500, color: "#fff", reveal: ease.out5(seg(t, 0.36, 1.16)), track: -3 });

  const th = theta(t), enter = ease.out5(seg(t, 0.4, 1.3)), done = ease.out5(seg(t, T_DONE, T_DONE + 0.6));
  g.save(); g.globalAlpha *= enter; g.translate(0, (1 - enter) * 50);
  const endL = { x: PX - Math.cos(th) * ARM, y: PY - Math.sin(th) * ARM }, endR = { x: PX + Math.cos(th) * ARM, y: PY + Math.sin(th) * ARM };
  const panL = { x: endL.x, y: endL.y + DROP }, panR = { x: endR.x, y: endR.y + DROP };

  // the pedestal
  g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 30; g.shadowOffsetY = 16;
  g.fillStyle = metal(g, PX - 110, 0, PX + 110, 0); g.beginPath(); g.ellipse(PX, 790, 118, 24, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(PX - 14, 780); g.lineTo(PX - 22, 690); g.lineTo(PX + 22, 690); g.lineTo(PX + 14, 780); g.closePath(); g.fillStyle = metal(g, PX - 22, 0, PX + 22, 0); g.fill();
  g.fillStyle = metal(g, PX - 14, 0, PX + 14, 0); rrect(g, PX - 14, PY, 28, 400, 10); g.fill(); g.restore();
  g.fillStyle = metal(g, PX - 14, 0, PX + 14, 0); rrect(g, PX - 14, PY, 28, 400, 10); g.fill();
  g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(PX - 8, PY + 14, 4, 380);

  // the chains and the pans
  const pan = (p, matched, side) => {
    g.strokeStyle = "rgba(220,228,240,.75)"; g.lineWidth = 2.4;
    for (const dx of [-100, 0, 100]) { g.beginPath(); g.moveTo(side === 0 ? endL.x : endR.x, side === 0 ? endL.y + 14 : endR.y + 14); g.lineTo(p.x + dx, p.y); g.stroke(); }
    g.save(); g.translate(p.x, p.y);
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 26; g.shadowOffsetY = 14;
    const bowl = g.createLinearGradient(-130, 0, 130, 0); bowl.addColorStop(0, "#7d8492"); bowl.addColorStop(0.3, "#e9ecf1"); bowl.addColorStop(0.7, "#b4bac5"); bowl.addColorStop(1, "#6a7180");
    g.beginPath(); g.moveTo(-120, 0); g.bezierCurveTo(-120, 52, 120, 52, 120, 0); g.closePath(); g.fillStyle = bowl; g.fill(); g.restore();
    g.save(); g.translate(p.x, p.y);
    const inner = g.createLinearGradient(0, -26, 0, 26); inner.addColorStop(0, "#3a4458"); inner.addColorStop(1, "#1b2438");
    g.fillStyle = inner; g.beginPath(); g.ellipse(0, 0, 120, 26, 0, 0, Math.PI * 2); g.fill(); g.restore();
  };
  const rim = (p) => { g.save(); g.translate(p.x, p.y); g.lineWidth = 6; g.strokeStyle = "#e9ecf1"; g.beginPath(); g.ellipse(0, 0, 120, 26, 0, 0, Math.PI); g.stroke(); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(0, -1, 120, 26, 0, Math.PI, Math.PI * 2); g.stroke(); g.restore(); };
  pan(panL, false, 0); pan(panR, false, 1);

  // what is in the pans, and what is falling into them
  for (let i = 0; i < N; i++) {
    const cl = bankLand(i), kx = (i % 2 ? 22 : -22) * 0.5, stackY = -8 - i * 9;
    const fall = seg(t, cl - FALL, cl);
    if (fall > 0) { const y = fall < 1 ? lerp(-90, panL.y + stackY, ease.in(fall)) : panL.y + stackY; coin(g, panL.x + kx, y); }
    const rl = recLand(i), rf = seg(t, rl - FALL, rl), rx = -78 + i * 39, ra = ((i * 53) % 7 - 3) * 0.045;
    if (rf > 0) { const settle = rf < 1 ? lerp(-100, panR.y - 36, ease.in(rf)) : panR.y - 36; receipt(g, panR.x + rx, settle, ra, t > rl + 0.25); }
    const ring = seg(t, rl, rl + 0.8);
    if (ring > 0 && ring < 1) { g.strokeStyle = rgb(GREEN, (1 - ring) * 0.85); g.lineWidth = 4 * (1 - ring) + 1; g.beginPath(); g.ellipse(PX, PY + 6, 54 + ring * 70, 16 + ring * 24, 0, 0, Math.PI * 2); g.stroke(); }
  }
  rim(panL); rim(panR);

  // the beam, tapered, with a bright edge
  g.save(); g.translate(PX, PY); g.rotate(th);
  g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 24; g.shadowOffsetY = 12;
  g.beginPath(); g.moveTo(-ARM - 8, -6); g.quadraticCurveTo(-ARM / 2, -20, 0, -20); g.quadraticCurveTo(ARM / 2, -20, ARM + 8, -6); g.lineTo(ARM + 8, 8); g.quadraticCurveTo(ARM / 2, 14, 0, 16); g.quadraticCurveTo(-ARM / 2, 14, -ARM - 8, 8); g.closePath();
  const bm = g.createLinearGradient(0, -20, 0, 16); bm.addColorStop(0, "#fbfcfd"); bm.addColorStop(0.45, "#c3c8d2"); bm.addColorStop(1, "#7d8492"); g.fillStyle = bm; g.fill(); g.shadowColor = "transparent";
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-ARM, -8); g.quadraticCurveTo(-ARM / 2, -18, 0, -18); g.quadraticCurveTo(ARM / 2, -18, ARM, -8); g.stroke();
  for (const sx of [-ARM, ARM]) { g.fillStyle = metal(g, sx - 14, -14, sx + 14, 14); disc(g, sx, 1, 15); g.fill(); }
  g.restore();
  const cap = g.createRadialGradient(PX - 8, PY - 10, 3, PX, PY, 32); cap.addColorStop(0, "#ffffff"); cap.addColorStop(1, "#8a919e");
  g.save(); g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 14; g.shadowOffsetY = 6; disc(g, PX, PY, 30); g.fillStyle = cap; g.fill(); g.restore();
  disc(g, PX, PY, 9); g.fillStyle = done > 0.4 ? rgb(GREEN) : "#3a4458"; g.fill();

  // the pan labels, and the check when the beam rests level
  for (const [p, label] of [[panL, "BANCO"], [panR, "TUS COBROS"]]) { const w = measure(g, label, 17, 700, 2.5) + 34; g.save(); g.translate(p.x, p.y + 78); rrect(g, -w / 2, -17, w, 34, 17); g.fillStyle = "rgba(255,255,255,.12)"; g.fill(); g.lineWidth = 1.2; g.strokeStyle = "rgba(255,255,255,.3)"; rrect(g, -w / 2 + 0.6, -16.4, w - 1.2, 32.8, 16.4); g.stroke(); text(g, label, 0, 6, { size: 17, weight: 700, color: "rgba(255,255,255,.85)", align: "center", track: 2.5 }); g.restore(); }
  if (done > 0) { g.save(); g.translate(PX, PY - 100); g.scale(done, done); g.shadowColor = "rgba(52,199,89,.6)"; g.shadowBlur = 30; g.shadowOffsetY = 8; disc(g, 0, 0, 44); const gg = g.createRadialGradient(-12, -16, 4, 0, 0, 44); gg.addColorStop(0, "#63d68f"); gg.addColorStop(1, "#1f9d55"); g.fillStyle = gg; g.fill(); g.shadowColor = "transparent"; check(g, 0, 2, 42, ease.out(seg(done, 0.3, 1)), "#fff", 8); g.restore(); }
  g.restore();

  // what is left for you to review, under the pans
  [[7.0, AMBER, "Diferencia de $150", 690], [7.5, RED, "Sin registro", 1070]].forEach(([at, c, label, x]) => {
    const k = ease.out5(seg(t, at, at + 0.6)); if (k <= 0) return;
    g.save(); g.globalAlpha *= k; g.translate(x, 735 - (1 - k) * 20);
    const w = measure(g, label, 24, 600, 0) + 74; g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 24; g.shadowOffsetY = 12; rrect(g, -w / 2, -29, w, 58, 29);
    const gl = g.createLinearGradient(0, -29, 0, 29); gl.addColorStop(0, "rgba(255,255,255,.20)"); gl.addColorStop(1, "rgba(255,255,255,.08)"); g.fillStyle = gl; g.fill(); g.shadowColor = "transparent";
    g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.35)"; rrect(g, -w / 2 + 0.75, -28.25, w - 1.5, 56.5, 28); g.stroke();
    g.fillStyle = rgb(c); disc(g, -w / 2 + 30, 0, 9); g.fill(); text(g, label, -w / 2 + 52, 9, { size: 24, weight: 600, color: "#fff" });
    g.restore();
  });

  // the count, on the left
  const pairs = clamp((t - T0) / STEP), count = Math.round(2847 * clamp((t - bankLand(0)) / (recLand(N - 1) - bankLand(0)))), cnt = ease.out5(seg(t, 1.2, 1.9));
  g.save(); g.globalAlpha *= cnt; g.translate(0, (1 - cnt) * 24);
  text(g, count.toLocaleString("en-US"), 76, 520, { size: 100, weight: 600, color: "#fff", track: -3 });
  text(g, "CUADRADOS", 80, 566, { size: 20, weight: 600, color: "rgba(255,255,255,.45)", track: 3 });
  const rev = ease.out5(seg(t, 7.0, 7.6));
  if (rev > 0) { g.save(); g.globalAlpha *= rev; rrect(g, 76, 604, 232, 58, 29); g.fillStyle = rgb(AMBER, 0.16); g.fill(); g.lineWidth = 1.5; g.strokeStyle = rgb(AMBER, 0.6); rrect(g, 76.75, 604.75, 230.5, 56.5, 28); g.stroke(); g.fillStyle = rgb(AMBER); disc(g, 106, 633, 9); g.fill(); text(g, "2 por revisar", 126, 642, { size: 25, weight: 600, color: rgb(AMBER) }); g.restore(); }
  g.restore();
  g.restore();
}
