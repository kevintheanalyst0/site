// "Cobros al día": invoices on a desk. Each has a coloured flag that tells how late it is, from green to red, and the late ones glow;
// a paper plane (the reminder) lands on the two oldest, and each is stamped PAGADA with its flag turning green. Warm dark palette,
// paper, soft light and grain.
import { W, H, seg, ease, text, measure, rrect, lerp, rnd, rgb, mix, disc, plane, check, clamp } from "./lib.js";
export const DURATION = 10;
const BG = "#140f0e", GREEN = [60, 207, 120], AMBER = [255, 176, 32], RED = [255, 69, 52], INK = "#2a1f1a";
const colorFor = (d) => (d < 45 ? mix(GREEN, AMBER, d / 45) : mix(AMBER, RED, clamp((d - 45) / 90)));

const docs = [["Súper Torres", "F000412", "$27,327", 151], ["Abarrotes Salazar", "F000388", "$23,656", 308], ["Papelería Navarro", "F000455", "$22,764", 344], ["Ferretería Díaz", "F000401", "$22,504", 211], ["Comercial Vargas", "F000467", "$20,859", 96]];
const PW = 252, PH = 340, T_AGE = 1.7, T_PLANE = [5.5, 6.6], TARGET = [2, 1], T_OUT = 9.3;
// thrown on a desk, not fanned out: different heights and angles
const POSES = [{ x: 455, y: 646, a: -0.10 }, { x: 620, y: 602, a: 0.05 }, { x: 785, y: 646, a: -0.03 }, { x: 950, y: 606, a: 0.08 }, { x: 1112, y: 650, a: -0.06 }];

function paperPath(g, w, h, fold) {
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - fold, -h / 2); g.lineTo(w / 2, -h / 2 + fold); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath();
}

function clip(g, x, y) {          // a silver paper clip
  g.save(); g.translate(x, y); g.strokeStyle = "#c9ced6"; g.lineWidth = 3.4; g.lineCap = g.lineJoin = "round";
  g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 5; g.shadowOffsetY = 3;
  g.beginPath(); g.moveTo(-7, 18); g.lineTo(-7, -14); g.arc(0, -14, 7, Math.PI, 0); g.lineTo(7, 22); g.arc(0, 22, 7, 0, Math.PI); g.lineTo(-14, -10); g.arc(-4, -10, 10, Math.PI, Math.PI * 1.9); g.stroke();
  g.restore();
}

function invoice(g, d, days, paid, glow, withClip) {
  const [name, folio, amount] = d, c = colorFor(days), flag = mix(c, GREEN, paid), FOLD = 30;
  g.save();
  if (glow > 0) { const gr = g.createRadialGradient(0, 0, PW * 0.3, 0, 0, PW * 1.15); gr.addColorStop(0, rgb(RED, 0.42 * glow)); gr.addColorStop(1, "rgba(255,69,52,0)"); g.fillStyle = gr; disc(g, 0, 0, PW * 1.15); g.fill(); }
  // the flag sticking out of the top edge
  g.save(); g.shadowColor = rgb(flag, 0.5); g.shadowBlur = 18; g.shadowOffsetY = 5; rrect(g, -PW / 2 + 22, -PH / 2 - 34, 104, 58, 10); g.fillStyle = rgb(flag); g.fill(); g.restore();
  g.fillStyle = "rgba(255,255,255,.22)"; rrect(g, -PW / 2 + 26, -PH / 2 - 31, 96, 6, 3); g.fill();
  if (paid > 0.5) check(g, -PW / 2 + 74, -PH / 2 - 14, 22, ease.out(seg(paid, 0.5, 1)), "#fff", 5);
  else text(g, `${Math.round(days)} d`, -PW / 2 + 74, -PH / 2 - 8, { size: 25, weight: 700, color: "#fff", align: "center" });
  // the sheet
  g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 40; g.shadowOffsetY = 20; paperPath(g, PW, PH, FOLD);
  const paper = g.createLinearGradient(-PW / 2, -PH / 2, PW / 2, PH / 2); paper.addColorStop(0, "#fdfaf3"); paper.addColorStop(1, "#efe7d6"); g.fillStyle = paper; g.fill(); g.restore();
  g.beginPath(); g.moveTo(PW / 2 - FOLD, -PH / 2); g.lineTo(PW / 2, -PH / 2 + FOLD); g.lineTo(PW / 2 - FOLD, -PH / 2 + FOLD); g.closePath(); g.fillStyle = "#d9ceb9"; g.fill();   // the folded corner
  // letterhead
  g.fillStyle = INK; rrect(g, -PW / 2 + 22, -PH / 2 + 26, 34, 34, 8); g.fill();
  g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(-PW / 2 + 31, -PH / 2 + 36, 16, 3); g.fillRect(-PW / 2 + 31, -PH / 2 + 43, 11, 3);
  text(g, "FACTURA", -PW / 2 + 68, -PH / 2 + 45, { size: 15, weight: 800, color: INK, track: 2.5 });
  text(g, folio, -PW / 2 + 68, -PH / 2 + 62, { size: 12.5, weight: 600, color: "rgba(42,31,26,.5)", track: 1 });
  g.strokeStyle = "rgba(42,31,26,.16)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-PW / 2 + 22, -PH / 2 + 82); g.lineTo(PW / 2 - 22, -PH / 2 + 82); g.stroke();
  text(g, "CLIENTE", -PW / 2 + 22, -PH / 2 + 108, { size: 11.5, weight: 700, color: "rgba(42,31,26,.42)", track: 2 });
  text(g, name, -PW / 2 + 22, -PH / 2 + 132, { size: 19, weight: 700, color: INK });
  // the lines of the invoice
  for (let i = 0; i < 4; i++) {
    const y = -PH / 2 + 164 + i * 24;
    g.fillStyle = "rgba(42,31,26,.11)"; rrect(g, -PW / 2 + 22, y, 92 + ((i * 37) % 54), 8, 4); g.fill();
    g.fillStyle = "rgba(42,31,26,.18)"; rrect(g, PW / 2 - 70, y, 48, 8, 4); g.fill();
  }
  g.strokeStyle = "rgba(42,31,26,.2)"; g.beginPath(); g.moveTo(-PW / 2 + 22, PH / 2 - 92); g.lineTo(PW / 2 - 22, PH / 2 - 92); g.stroke();
  text(g, "TOTAL", -PW / 2 + 22, PH / 2 - 62, { size: 11.5, weight: 700, color: "rgba(42,31,26,.42)", track: 2 });
  text(g, amount, -PW / 2 + 22, PH / 2 - 26, { size: 34, weight: 800, color: INK, track: -1 });
  if (withClip) clip(g, PW / 2 - 52, -PH / 2 + 8);
  g.restore();
}

function stamp(g, k) {
  if (k <= 0) return;
  const e = ease.out5(k), sc = lerp(1.7, 1, e);
  g.save(); g.translate(26, 52); g.rotate(-0.2); g.scale(sc * 0.86, sc * 0.86); g.globalAlpha *= Math.min(1, k * 3);
  g.strokeStyle = "rgba(31,157,85,.92)"; g.lineWidth = 5; rrect(g, -104, -34, 208, 68, 10); g.stroke(); g.lineWidth = 2; rrect(g, -97, -27, 194, 54, 6); g.stroke();
  text(g, "PAGADA", 0, 14, { size: 38, weight: 800, color: "rgba(31,157,85,.95)", align: "center", track: 3 });
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, T_OUT, T_OUT + 0.55)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[900, 520, 760, "rgba(150,70,40,.42)"], [120, 40, 640, "rgba(255,200,160,.10)"]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.fillStyle = "rgba(255,235,210,.035)"; for (let i = 0; i < 1500; i++) g.fillRect(rnd(i) * W, rnd(i + 5000) * H, 1.6, 1.6);   // film grain
  g.save(); g.globalAlpha = A;

  text(g, "FACTURAS POR COBRAR", 76, 76, { size: 20, weight: 600, color: "rgba(255,255,255,.4)", track: 3, alpha: ease.out(seg(t, 0.1, 0.7)) });
  text(g, "Que te paguen", 76, 205, { size: 124, weight: 500, color: "#fff", reveal: ease.out5(seg(t, 0.2, 1.0)), track: -3 });
  text(g, "a tiempo.", 76, 330, { size: 124, weight: 500, color: rgb(GREEN), reveal: ease.out5(seg(t, 0.36, 1.16)), track: -3 });

  const age = ease.inOut(seg(t, T_AGE, T_AGE + 3.0));
  const lifted = (i) => { const k = TARGET.indexOf(i); return k < 0 ? 0 : ease.out5(seg(t, T_PLANE[k] + 0.55, T_PLANE[k] + 1.1)); };
  const paidOf = (i) => { const k = TARGET.indexOf(i); return k < 0 ? 0 : ease.out(seg(t, T_PLANE[k] + 0.95, T_PLANE[k] + 1.6)); };
  const order = [0, 1, 2, 3, 4].sort((a, b) => (lifted(a) + (TARGET.indexOf(a) + 1) * 0.001) - (lifted(b) + (TARGET.indexOf(b) + 1) * 0.001) || a - b);   // the one reminded last ends on top
  order.forEach((i) => {
    const p = POSES[i], land = ease.out5(seg(t, 0.4 + i * 0.14, 1.3 + i * 0.14)), lf = lifted(i), pd = paidOf(i);
    const days = docs[i][3] * age * (1 - pd), glow = days > 100 ? clamp((days - 100) / 120) * (0.75 + 0.25 * Math.sin(t * 4 + i)) * (1 - pd) : 0;
    const hover = Math.sin(t * 0.9 + i * 1.4) * 3;
    g.save(); g.translate(p.x, p.y - (1 - land) * 300 - lf * 38 + hover); g.rotate(p.a * (1 - lf) + (1 - land) * 0.5); g.scale(0.92 + lf * 0.05, 0.92 + lf * 0.05);
    invoice(g, docs[i], days, pd, glow, i === 0 || i === 3);
    const kk = TARGET.indexOf(i);
    if (kk >= 0) stamp(g, seg(t, T_PLANE[kk] + 1.0, T_PLANE[kk] + 1.5));
    g.restore();
  });

  // the reminders: a paper plane from the lower left to each of the two oldest
  TARGET.forEach((i, k) => {
    const f = seg(t, T_PLANE[k], T_PLANE[k] + 0.9);
    if (f <= 0 || f >= 1) return;
    const p = POSES[i], sx = -90, sy = 760, ex = p.x, ey = p.y - 120, cx = (sx + ex) / 2 - 60, cy = Math.min(sy, ey) - 230;
    const bez = (v) => [(1 - v) ** 2 * sx + 2 * (1 - v) * v * cx + v * v * ex, (1 - v) ** 2 * sy + 2 * (1 - v) * v * cy + v * v * ey];
    const u = ease.inOut(f), [x, y] = bez(u), [x2, y2] = bez(Math.min(1, u + 0.02));
    for (let s = 1; s <= 14; s++) { const [tx, ty] = bez(Math.max(0, u - s * 0.022)); g.fillStyle = `rgba(255,240,225,${0.34 * (1 - s / 14)})`; disc(g, tx, ty, 5.5 - s * 0.32); g.fill(); }
    g.save(); g.globalAlpha *= 1 - seg(f, 0.9, 1); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 20; g.shadowOffsetY = 10; plane(g, x, y, 38, Math.atan2(y2 - y, x2 - x), "#fff7ec", "rgba(60,30,10,.2)"); g.restore();
  });
  g.restore();
}
