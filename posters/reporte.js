// "Un reporte que se arma solo": the Monday report by hand is struck out (first half, untouched) and then the report builds itself: a sheet
// whose pieces fly in and snap into place, and which sends itself out as Excel, PDF and mail.
import { W, H, seg, ease, text, measure, rrect, lerp, fmt, font, rnd, rgb, disc, plane, check, clamp } from "./lib.js";
export const DURATION = 10;
const INK = "#141414", HEAD = "#10201f", BG = "#f7fcfb", ORANGE = "#0fb5a6", DEEP = "#0fb5a6", MUTE = "rgba(16,32,31,.45)";   // ORANGE is the accent: a green cyan now; the page is white

export function draw(g, t) {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const sky = g.createRadialGradient(300, 80, 0, 300, 80, 900); sky.addColorStop(0, "rgba(15,181,166,.14)"); sky.addColorStop(1, "rgba(15,181,166,0)"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // a faint spreadsheet underneath: the thing being left behind
  g.strokeStyle = "rgba(15,181,166,.11)"; g.lineWidth = 1;
  for (let x = 0; x <= W; x += 80) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, H); g.stroke(); }
  for (let y = 0; y <= H; y += 46) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }

  // phase A: the report done by hand
  const outA = ease.in(seg(t, 3.95, 4.45));
  const lines = ["Cada lunes,", "el reporte", "a mano."];
  lines.forEach((l, i) => {
    const k = ease.out5(seg(t, 0.15 + i * 0.16, 0.95 + i * 0.16));
    const y = 205 + i * 128 - outA * 170;
    text(g, l, 76, y, { size: 124, weight: 500, color: HEAD, reveal: k, alpha: 1 - outA, track: -3 });
    const strike = ease.inOut(seg(t, 2.9 + i * 0.28, 3.5 + i * 0.28));
    if (strike > 0 && outA < 1) {
      const w = measure(g, l, 124, 500, -3);
      g.save(); g.globalAlpha = 1 - outA; g.strokeStyle = DEEP; g.lineWidth = 9; g.lineCap = "round";
      g.beginPath(); g.moveTo(80, y - 44); g.lineTo(80 + w * strike, y - 44); g.stroke(); g.restore();
    }
  });
  text(g, "UN LUNES CUALQUIERA", 76, 70, { size: 20, weight: 600, color: MUTE, track: 3, alpha: ease.out(seg(t, 0.1, 0.7)) * (1 - outA) });


  // phase B: the page builds itself
  const inB = seg(t, 4.2, 4.8), outB = ease.in(seg(t, 9.3, 9.85)), a = 1 - outB;
  const glow = g.createRadialGradient(1020, 760, 0, 1020, 760, 760); glow.addColorStop(0, `rgba(15,181,166,${0.30 * ease.out(inB) * a})`); glow.addColorStop(1, "rgba(15,181,166,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.fillStyle = `rgba(0,60,70,${0.05 * ease.out(inB) * a})`; for (let i = 0; i < 1500; i++) g.fillRect(rnd(i) * W, rnd(i + 5000) * H, 1.6, 1.6);   // film grain
  text(g, "Se arma", 76, 190, { size: 124, weight: 500, color: HEAD, reveal: ease.out5(inB), alpha: a, track: -3 });
  const w1 = measure(g, "Se arma ", 124, 500, -3);
  text(g, "solo.", 76 + w1, 190, { size: 124, weight: 500, color: DEEP, reveal: ease.out5(seg(t, 4.35, 4.95)), alpha: a, track: -3 });

  const SX = 905, SY = 520, SW = 520, SH = 590;                       // the sheet, centre and size
  const rise = ease.out5(seg(t, 4.5, 5.3)), sent = ease.inOut(seg(t, 8.5, 9.1));
  g.save(); g.globalAlpha = a * rise; g.translate(SX + sent * 80, SY + (1 - rise) * 90 - sent * 30); g.rotate(-0.035 + sent * 0.05);
  g.shadowColor = "rgba(0,70,66,.30)"; g.shadowBlur = 60; g.shadowOffsetY = 30; rrect(g, -SW / 2, -SH / 2, SW, SH, 14); g.fillStyle = "#ffffff"; g.fill(); g.shadowColor = "transparent";
  g.fillStyle = "rgba(20,20,20,.05)"; g.fillRect(-SW / 2, -SH / 2 + 80, SW, 1.5);

  // every piece arrives from its own side, then settles
  const piece = (at, dx, dy, rot, draw) => {
    const k = ease.out5(seg(t, at, at + 0.75)); if (k <= 0) return;
    g.save(); g.globalAlpha *= clamp(k * 1.6); g.translate((1 - k) * dx, (1 - k) * dy); g.rotate((1 - k) * rot); draw(k); g.restore();
  };
  const L = -SW / 2 + 30, R = SW / 2 - 30;
  piece(5.0, 0, -260, -0.05, () => {                                  // header
    g.fillStyle = ORANGE; rrect(g, L, -SH / 2 + 22, 46, 46, 12); g.fill();
    g.fillStyle = "#fff"; g.fillRect(L + 12, -SH / 2 + 36, 22, 4); g.fillRect(L + 12, -SH / 2 + 46, 15, 4);
    text(g, "Reporte semanal", L + 62, -SH / 2 + 40, { size: 23, weight: 700, color: INK });
    text(g, "Del lunes 11 al domingo 17", L + 62, -SH / 2 + 62, { size: 13.5, weight: 500, color: "rgba(20,20,20,.45)" });
    rrect(g, R - 92, -SH / 2 + 30, 92, 32, 16); g.fillStyle = "rgba(20,20,20,.07)"; g.fill(); text(g, "nov 2026", R - 46, -SH / 2 + 52, { size: 14, weight: 600, color: "rgba(20,20,20,.6)", align: "center" });
  });
  [["VENTAS", 238843, "$"], ["PEDIDOS", 73, ""], ["TICKET", 3272, "$"]].forEach(([label, v, pre], i) => {
    piece(5.3 + i * 0.16, -420 + i * 60, 40, -0.08, (k) => {
      const cw = (SW - 60 - 24) / 3, x = L + i * (cw + 12), y = -SH / 2 + 104, c = ease.out(seg(t, 5.7 + i * 0.16, 6.9 + i * 0.16));
      g.save(); g.shadowColor = "rgba(0,70,66,.14)"; g.shadowBlur = 16; g.shadowOffsetY = 6; rrect(g, x, y, cw, 96, 14); g.fillStyle = "#fff"; g.fill(); g.restore();
      g.strokeStyle = "rgba(20,20,20,.07)"; g.lineWidth = 1; rrect(g, x + .5, y + .5, cw - 1, 95, 14); g.stroke();
      text(g, label, x + 16, y + 28, { size: 11.5, weight: 700, color: "rgba(20,20,20,.42)", track: 2 });
      text(g, `${pre}${fmt(v * c)}`, x + 16, y + 68, { size: i === 0 ? 29 : 30, weight: 700, color: INK, track: -1 });
      if (i === 0) { rrect(g, x + cw - 66, y + 10, 56, 24, 12); g.fillStyle = INK; g.fill(); text(g, "▲ 7 %", x + cw - 38, y + 27, { size: 13, weight: 700, color: "#fff", align: "center" }); }
    });
  });
  piece(5.8, 0, 300, 0.05, () => {                                   // the bars of the week against the one before
    const x0 = L, y0 = -SH / 2 + 222, w = SW - 60, h = 182;
    g.save(); g.shadowColor = "rgba(0,70,66,.12)"; g.shadowBlur = 16; g.shadowOffsetY = 6; rrect(g, x0, y0, w, h, 16); g.fillStyle = "#fff"; g.fill(); g.restore();
    text(g, "Ventas por día", x0 + 18, y0 + 30, { size: 14.5, weight: 700, color: INK });
    rrect(g, x0 + w - 190, y0 + 14, 12, 12, 3); g.fillStyle = INK; g.fill(); text(g, "Esta semana", x0 + w - 172, y0 + 25, { size: 12, weight: 500, color: "rgba(20,20,20,.55)" });
    rrect(g, x0 + w - 86, y0 + 14, 12, 12, 3); g.fillStyle = "rgba(20,20,20,.16)"; g.fill(); text(g, "Antes", x0 + w - 68, y0 + 25, { size: 12, weight: 500, color: "rgba(20,20,20,.55)" });
    const data = [0.5, 0.36, 0.46, 0.7, 0.92, 0.6, 0.2], prev = [0.42, 0.4, 0.4, 0.55, 0.7, 0.66, 0.26], base = y0 + h - 30, mh = 96, bw = (w - 36) / 7;
    for (let i = 0; i < 7; i++) {
      const k = ease.out5(seg(t, 6.1 + i * 0.09, 7.0 + i * 0.09)), x = x0 + 18 + i * bw;
      g.fillStyle = "rgba(20,20,20,.14)"; rrect(g, x + 5, base - prev[i] * mh * k, bw - 18, Math.max(1, prev[i] * mh * k), 5); g.fill();
      g.fillStyle = i === 4 ? ORANGE : INK; rrect(g, x, base - data[i] * mh * k, bw - 18, Math.max(1, data[i] * mh * k), 5); g.fill();
      text(g, ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"][i], x + (bw - 18) / 2, base + 19, { size: 12, weight: 500, color: "rgba(20,20,20,.42)", align: "center" });
    }
  });
  piece(6.4, 380, 60, 0.06, () => {                                  // the trend line
    const x0 = L, y0 = -SH / 2 + 424, w = 262, h = 138;
    g.save(); g.shadowColor = "rgba(0,70,66,.12)"; g.shadowBlur = 16; g.shadowOffsetY = 6; rrect(g, x0, y0, w, h, 16); g.fillStyle = "#fff"; g.fill(); g.restore();
    text(g, "Tendencia", x0 + 18, y0 + 30, { size: 14.5, weight: 700, color: INK });
    const pts = [0.2, 0.36, 0.28, 0.52, 0.46, 0.7, 0.62, 0.86], p = ease.inOut(seg(t, 6.8, 7.7)), px = (i) => x0 + 20 + (i / 7) * (w - 40), py = (v) => y0 + h - 22 - v * (h - 66);
    g.save(); g.beginPath(); g.rect(x0, y0, 20 + (w - 20) * p, h); g.clip();
    g.beginPath(); pts.forEach((v, i) => (i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v)))); g.lineTo(px(7), y0 + h - 22); g.lineTo(px(0), y0 + h - 22); g.closePath();
    const ar = g.createLinearGradient(0, y0 + 40, 0, y0 + h); ar.addColorStop(0, "rgba(15,181,166,.30)"); ar.addColorStop(1, "rgba(15,181,166,0)"); g.fillStyle = ar; g.fill();
    g.beginPath(); pts.forEach((v, i) => (i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v)))); g.strokeStyle = ORANGE; g.lineWidth = 3.4; g.lineJoin = g.lineCap = "round"; g.stroke(); g.restore();
    if (p > 0.97) { g.fillStyle = "#fff"; g.strokeStyle = ORANGE; g.lineWidth = 3.4; disc(g, px(7), py(pts[7]), 6); g.fill(); g.stroke(); }
  });
  piece(6.7, 300, 160, -0.07, () => {                                // how it splits
    const x0 = L + 278, y0 = -SH / 2 + 424, w = SW - 60 - 278, h = 138;
    g.save(); g.shadowColor = "rgba(0,70,66,.12)"; g.shadowBlur = 16; g.shadowOffsetY = 6; rrect(g, x0, y0, w, h, 16); g.fillStyle = "#fff"; g.fill(); g.restore();
    const parts = [[0.42, ORANGE], [0.3, "#141414"], [0.18, "#9a948a"], [0.1, "#d8d1c4"]], sweep = ease.inOut(seg(t, 7.0, 7.9)), cx = x0 + w / 2, cy = y0 + h / 2 + 4, r = 40;
    let a0 = -Math.PI / 2; g.lineWidth = 16; g.lineCap = "butt";
    for (const [v, c] of parts) { const a1 = a0 + v * Math.PI * 2 * sweep; if (a1 > a0 + 0.001) { g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); } a0 += v * Math.PI * 2 * sweep; }
    text(g, "42 %", cx, cy + 7, { size: 20, weight: 700, color: INK, align: "center", alpha: sweep });
  });
  g.restore();

  // the report sends itself: Excel, PDF and mail
  [["Excel", "table", 8.0], ["PDF", "doc", 8.25], ["Correo", "mail", 8.5]].forEach(([label, kind, at], i) => {
    const k = ease.out5(seg(t, at, at + 0.7)); if (k <= 0) return;
    g.save(); g.globalAlpha = a * k; g.translate(190 + (1 - k) * 90, 520 + i * 92 + Math.sin(t * 1.4 + i) * 3);
    g.shadowColor = "rgba(0,70,66,.20)"; g.shadowBlur = 28; g.shadowOffsetY = 14; rrect(g, -108, -35, 216, 70, 35); const gl = g.createLinearGradient(0, -35, 0, 35); gl.addColorStop(0, "rgba(255,255,255,.97)"); gl.addColorStop(1, "rgba(255,255,255,.76)"); g.fillStyle = gl; g.fill(); g.shadowColor = "transparent";
    g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.95)"; rrect(g, -107, -34, 214, 68, 34); g.stroke(); g.lineWidth = 1; g.strokeStyle = "rgba(20,20,20,.07)"; rrect(g, -108, -35, 216, 70, 35); g.stroke();
    g.strokeStyle = "rgba(20,20,20,.78)"; g.fillStyle = "rgba(20,20,20,.78)"; g.lineWidth = 2.7; g.lineJoin = g.lineCap = "round"; g.save(); g.translate(-68, 0);
    if (kind === "table") { rrect(g, -13, -13, 26, 26, 5); g.stroke(); g.beginPath(); g.moveTo(-13, -3); g.lineTo(13, -3); g.moveTo(-13, 6); g.lineTo(13, 6); g.moveTo(-2, -13); g.lineTo(-2, 13); g.stroke(); }
    if (kind === "doc") { g.beginPath(); g.moveTo(-10, -14); g.lineTo(4, -14); g.lineTo(11, -7); g.lineTo(11, 14); g.lineTo(-10, 14); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-5, 0); g.lineTo(6, 0); g.moveTo(-5, 6); g.lineTo(6, 6); g.stroke(); }
    if (kind === "mail") { rrect(g, -14, -10, 28, 20, 5); g.stroke(); g.beginPath(); g.moveTo(-13, -8); g.lineTo(0, 2); g.lineTo(13, -8); g.stroke(); }
    g.restore();
    text(g, label, -38, 10, { size: 27, weight: 600, color: INK });
    const ck = ease.out5(seg(t, at + 0.5, at + 1.0)); if (ck > 0) { g.save(); g.translate(78, 0); g.scale(ck, ck); disc(g, 0, 0, 17); g.fillStyle = "#1f9d55"; g.fill(); check(g, 0, 1, 16, 1, "#fff", 3.6); g.restore(); }
    g.restore();
  });
  // a paper plane leaves with it
  const f = seg(t, 8.5, 9.3);
  if (f > 0 && f < 1) { const e = ease.inOut(f), x = lerp(SX + 160, 1380, e), y = lerp(SY - 220, 80, e) - Math.sin(e * Math.PI) * 60; g.save(); g.globalAlpha = a; g.shadowColor = "rgba(0,70,66,.3)"; g.shadowBlur = 16; g.shadowOffsetY = 8; plane(g, x, y, 34, -0.55 - e * 0.2, "#fff", "rgba(0,70,66,.14)"); g.restore(); }
}
