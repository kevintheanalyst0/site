// "Tus números a la mano": a phone with the dashboard alive on its screen: the ring fills toward the goal, the numbers count up, the bars rise
// against a dashed goal line, a finger taps a bar. Glass chips float around it. Dark green palette, titanium, glass, soft light, grain.
import { W, H, seg, ease, text, measure, rrect, lerp, rnd, rgb, mix, disc, check, clamp, fmt } from "./lib.js";
export const DURATION = 10;
const BG = "#0b1411", MINT = [52, 199, 140], AMBER = [255, 176, 32], INK = "#17201b";
const PX = 850, PY = 436, SW = 308, SH = 660, T_OUT = 9.3;
const bars = [0.38, 0.62, 0.45, 0.8, 0.58, 0.72, 0.5, 0.88, 0.66, 0.92, 0.7, 0.84];

function card(g, x, y, w, h, r = 22) {
  g.save(); g.shadowColor = "rgba(20,40,30,.14)"; g.shadowBlur = 18; g.shadowOffsetY = 6; rrect(g, x, y, w, h, r); g.fillStyle = "#fff"; g.fill(); g.restore();
}
const reveal = (t, a) => ease.out5(seg(t, a, a + 0.7));

function screen(g, t) {
  const X = -SW / 2, Y = -SH / 2;
  g.fillStyle = "#f3f5f2"; g.fillRect(X, Y, SW, SH);
  // status bar and island
  text(g, "9:41", X + 30, Y + 40, { size: 16, weight: 700, color: INK });
  rrect(g, -48, Y + 12, 96, 30, 15); g.fillStyle = "#0b0f0d"; g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = INK; rrect(g, X + SW - 70 + i * 9, Y + 36 - (i + 1) * 3.4, 5, (i + 1) * 3.4 + 2, 1.5); g.fill(); }
  rrect(g, X + SW - 40, Y + 28, 22, 12, 3.5); g.strokeStyle = "rgba(23,32,27,.55)"; g.lineWidth = 1.6; g.stroke(); g.fillStyle = INK; rrect(g, X + SW - 38, Y + 30, 15, 8, 2); g.fill();

  const slide = (a, fn) => { const k = reveal(t, a); if (k <= 0) return; g.save(); g.globalAlpha *= k; g.translate(0, (1 - k) * 22); fn(); g.restore(); };
  // header and period pills
  slide(1.1, () => {
    g.fillStyle = rgb(MINT); disc(g, X + 36, Y + 92, 17); g.fill(); text(g, "C", X + 36, Y + 99, { size: 18, weight: 800, color: "#fff", align: "center" });
    text(g, "Resumen", X + 64, Y + 99, { size: 23, weight: 700, color: INK });
    [["Este mes", true], ["Mes pasado", false], ["Todo", false]].reduce((px, [l, on]) => { const w = measure(g, l, 13, 600, 0) + 26; rrect(g, px, Y + 128, w, 30, 15); g.fillStyle = on ? INK : "rgba(23,32,27,.07)"; g.fill(); text(g, l, px + w / 2, Y + 148, { size: 13, weight: 600, color: on ? "#fff" : "rgba(23,32,27,.7)", align: "center" }); return px + w + 8; }, X + 18);
  });
  // the ring
  slide(1.5, () => {
    card(g, X + 16, Y + 176, SW - 32, 218);
    const cx = 0, cy = Y + 176 + 96, fill = ease.inOut(seg(t, 2.1, 3.9)) * 0.93;
    g.lineWidth = 16; g.lineCap = "round"; g.strokeStyle = "rgba(23,32,27,.08)"; g.beginPath(); g.arc(cx, cy, 64, 0, Math.PI * 2); g.stroke();
    if (fill > 0.004) { g.strokeStyle = rgb(fill > 0.9 ? AMBER : MINT); g.beginPath(); g.arc(cx, cy, 64, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill); g.stroke(); }
    text(g, `${Math.round(fill * 100)} %`, cx, cy + 14, { size: 42, weight: 700, color: INK, align: "center", track: -1 });
    text(g, "AVANCE VS. META", cx, Y + 176 + 188, { size: 11, weight: 700, color: "rgba(23,32,27,.45)", align: "center", track: 2 });
    text(g, "$561,543 de $603,000", cx, Y + 176 + 206, { size: 12.5, weight: 500, color: "rgba(23,32,27,.55)", align: "center" });
  });
  // two numbers
  slide(2.2, () => {
    const k = ease.out(seg(t, 2.8, 4.0));
    for (const [i, label, val, hint] of [[0, "Ventas", `$${fmt(561543 * k)}`, "▲ 3 % vs. mes anterior"], [1, "Pedidos", fmt(182 * k), "182 en el mes"]]) {
      const x = X + 16 + i * 144; card(g, x, Y + 406, 130, 76, 18);
      text(g, label, x + 14, Y + 428, { size: 11.5, weight: 600, color: "rgba(23,32,27,.5)" });
      text(g, val, x + 14, Y + 454, { size: i ? 24 : 21, weight: 700, color: INK });
      text(g, hint, x + 14, Y + 472, { size: 9.5, weight: 600, color: i ? "rgba(23,32,27,.4)" : rgb(MINT.map((v) => v * 0.75)) });
    }
  });
  // the days against the goal
  slide(2.9, () => {
    card(g, X + 16, Y + 494, SW - 32, 118);
    const bx = X + 34, bw = (SW - 68) / bars.length, base = Y + 594, top = Y + 516, gl = base - (base - top) * 0.62;
    const tap = seg(t, 5.7, 6.1), hot = 8;
    bars.forEach((v, i) => {
      const k = ease.out5(seg(t, 3.4 + i * 0.07, 4.2 + i * 0.07)), h = (base - top) * v * k, over = v >= 0.62;
      g.fillStyle = i === hot && tap > 0 ? rgb(AMBER) : over ? rgb(MINT) : "rgba(23,32,27,.16)"; rrect(g, bx + i * bw + 2.5, base - h, bw - 5, h, 3); g.fill();
    });
    const line = ease.inOut(seg(t, 4.3, 5.1)); g.strokeStyle = rgb([255, 138, 31]); g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(bx, gl); g.lineTo(bx + (SW - 68) * line, gl); g.stroke(); g.setLineDash([]);
    const tip = ease.out5(seg(t, 6.0, 6.5));
    if (tip > 0) { const x = bx + hot * bw + bw / 2; g.save(); g.globalAlpha *= tip; g.translate(x, base - (base - top) * bars[hot] - 22 - (1 - tip) * 8); rrect(g, -34, -15, 68, 28, 9); g.fillStyle = INK; g.fill(); text(g, "$58 mil", 0, 4, { size: 12.5, weight: 700, color: "#fff", align: "center" }); g.restore(); }
  });
  // the tab bar
  g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(X, Y + SH - 46, SW, 46);
  g.strokeStyle = "rgba(23,32,27,.08)"; g.lineWidth = 1; g.beginPath(); g.moveTo(X, Y + SH - 46); g.lineTo(X + SW, Y + SH - 46); g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = i === 0 ? rgb(MINT) : "rgba(23,32,27,.22)"; rrect(g, X + 46 + i * 70, Y + SH - 31, 22, 16, 5); g.fill(); }
  // the finger
  const tapK = seg(t, 5.5, 6.3);
  if (tapK > 0 && tapK < 1) {
    const bx = X + 34, bw = (SW - 68) / bars.length, fx = bx + 8 * bw + bw / 2, fy = Y + 594 - (594 - 516) * 0.9 * 0.4;
    const approach = ease.out(seg(tapK, 0, 0.45)), press = Math.sin(clamp((tapK - 0.4) / 0.2) * Math.PI);
    g.save(); g.translate(fx + 30 * (1 - approach), fy + 46 * (1 - approach)); g.globalAlpha *= 1 - seg(tapK, 0.85, 1);
    g.fillStyle = "rgba(255,255,255,.55)"; g.strokeStyle = "rgba(23,32,27,.35)"; g.lineWidth = 2; disc(g, 0, 0, 24 - press * 4); g.fill(); g.stroke();
    if (tapK > 0.4) { g.strokeStyle = rgb(AMBER, (1 - seg(tapK, 0.4, 1)) * 0.9); g.lineWidth = 3; disc(g, 0, 0, 24 + seg(tapK, 0.4, 1) * 34); g.stroke(); }
    g.restore();
  }
}

function phone(g, t) {
  g.save(); g.translate(PX, PY);
  g.save(); g.fillStyle = "rgba(0,0,0,.4)"; g.filter = "blur(30px)"; g.beginPath(); g.ellipse(24, SH / 2 + 56, SW * 0.55, 34, 0, 0, Math.PI * 2); g.fill(); g.restore();
  const fw = 14, w = SW + fw * 2, h = SH + fw * 2;
  // titanium frame
  g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 50; g.shadowOffsetY = 28; rrect(g, -w / 2, -h / 2, w, h, 62);
  const fr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); fr.addColorStop(0, "#d8dde4"); fr.addColorStop(0.3, "#8d94a1"); fr.addColorStop(0.55, "#d5dae1"); fr.addColorStop(1, "#6d7482"); g.fillStyle = fr; g.fill(); g.restore();
  g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.7)"; rrect(g, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 61); g.stroke();
  g.fillStyle = "#58606d"; for (const [dy, hh] of [[-130, 58], [-48, 84], [60, 84]]) { rrect(g, -w / 2 - 4, dy, 5, hh, 2); g.fill(); }
  rrect(g, w / 2 - 1, -80, 5, 120, 2); g.fill();
  rrect(g, -SW / 2 - 8, -SH / 2 - 8, SW + 16, SH + 16, 54); g.fillStyle = "#06090a"; g.fill();   // the black bezel
  // the screen
  g.save(); rrect(g, -SW / 2, -SH / 2, SW, SH, 46); g.clip(); screen(g, t);
  const refl = g.createLinearGradient(-SW / 2, -SH / 2, SW * 0.2, SH * 0.1); refl.addColorStop(0, "rgba(255,255,255,.20)"); refl.addColorStop(0.5, "rgba(255,255,255,0)"); g.fillStyle = refl; g.fillRect(-SW / 2, -SH / 2, SW, SH);
  g.restore();
  g.restore();
}

function chip(g, label, dot, w) {
  g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 28; g.shadowOffsetY = 14; rrect(g, -w / 2, -31, w, 62, 31);
  const gl = g.createLinearGradient(0, -31, 0, 31); gl.addColorStop(0, "rgba(255,255,255,.22)"); gl.addColorStop(1, "rgba(255,255,255,.08)"); g.fillStyle = gl; g.fill(); g.shadowColor = "transparent";
  g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.34)"; rrect(g, -w / 2 + 0.75, -30.25, w - 1.5, 60.5, 30); g.stroke();
  g.fillStyle = rgb(dot); disc(g, -w / 2 + 32, 0, 10); g.fill();
  text(g, label, -w / 2 + 54, 9, { size: 26, weight: 600, color: "#fff" });
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, T_OUT, T_OUT + 0.55)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[PX, 470, 760, "rgba(52,199,140,.24)"], [140, 50, 640, "rgba(190,255,225,.07)"]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.fillStyle = "rgba(210,255,235,.035)"; for (let i = 0; i < 1500; i++) g.fillRect(rnd(i) * W, rnd(i + 5000) * H, 1.6, 1.6);
  g.save(); g.globalAlpha = A;

  text(g, "TU NEGOCIO, DE UN VISTAZO", 76, 76, { size: 20, weight: 600, color: "rgba(255,255,255,.42)", track: 3, alpha: ease.out(seg(t, 0.1, 0.7)) });
  text(g, "Tus", 76, 190, { size: 112, weight: 500, color: "#fff", reveal: ease.out5(seg(t, 0.2, 1.0)), track: -3 });
  text(g, "números", 76, 302, { size: 112, weight: 500, color: "#fff", reveal: ease.out5(seg(t, 0.34, 1.14)), track: -3 });
  text(g, "a la mano.", 76, 414, { size: 112, weight: 500, color: rgb(MINT), reveal: ease.out5(seg(t, 0.48, 1.28)), track: -3 });

  const enter = ease.out5(seg(t, 0.3, 1.3));
  g.save(); g.translate(0, (1 - enter) * 70 + Math.sin(t * 0.8) * 5); g.translate(PX, PY); g.rotate(-0.045 + Math.sin(t * 0.55) * 0.008); g.translate(-PX, -PY);
  phone(g, t); g.restore();

  // glass chips floating around the phone
  [[4.4, "Morelia  94 %", AMBER, 250, 395, 600], [4.9, "Uruapan  92 %", AMBER, 238, 340, 690], [5.4, "Zamora  94 %", AMBER, 238, 375, 780], [6.2, "▲ 3 %", MINT, 150, 1108, 300], [6.7, "Cerca de la meta", AMBER, 250, 1124, 545]].forEach(([at, label, c, w, x, y], i) => {
    const k = ease.out5(seg(t, at, at + 0.7)); if (k <= 0) return;
    g.save(); g.globalAlpha *= k; g.translate(x, y + (1 - k) * 26 + Math.sin(t * 1.1 + i * 1.7) * 6); chip(g, label, c, w); g.restore();
  });
  g.restore();
}
