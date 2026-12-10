// "¿Qué te quita tiempo?": a watch whose time is eaten, slice by slice, by the chores that fly into it. Then a frosted-glass message
// box takes the answer: a paper plane leaves, the watch gets its time back and a check appears. Real materials (brushed metal bezel,
// glass reflection, soft light and grain), one accent colour.
import { W, H, seg, ease, text, measure, rrect, lerp, rnd, disc, plane, check } from "./lib.js";
export const DURATION = 10;
const BG = "#0d0b0b", INK = "#141414", HEAD = "#ffffff", ORANGE = "#e5252b", GREEN = "#1f9d55";   // ORANGE is the accent: red now
const CX = 930, CY = 492, R = 206;
const chores = [["Excel", "table"], ["Facturas", "receipt"], ["Reportes", "bars"], ["Correos", "mail"], ["Inventario", "box"]];
const T_FLY = 2.3, GAP = 0.6, T_BAR = 5.9, T_TYPE = 6.2, T_SEND = 7.2, T_BACK = 7.9, T_CHECK = 8.5, T_OUT = 9.3;
const SLICE = (Math.PI * 2 * 5) / 6 / chores.length;
const slot = (i) => ({ x: 182 + (i % 3) * 226, y: 476 + Math.floor(i / 3) * 96 });

// line icons on one grid: 28 px, 2.6 px strokes, round ends
function icon(g, kind, x, y, color) {
  g.save(); g.translate(x, y); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.7; g.lineJoin = g.lineCap = "round";
  if (kind === "table") { rrect(g, -13, -13, 26, 26, 5); g.stroke(); g.beginPath(); g.moveTo(-13, -3); g.lineTo(13, -3); g.moveTo(-13, 6); g.lineTo(13, 6); g.moveTo(-2, -13); g.lineTo(-2, 13); g.stroke(); }
  if (kind === "receipt") { g.beginPath(); g.moveTo(-10, -14); g.lineTo(10, -14); g.lineTo(10, 14); g.lineTo(5, 10); g.lineTo(0, 14); g.lineTo(-5, 10); g.lineTo(-10, 14); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-5, -6); g.lineTo(5, -6); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); }
  if (kind === "bars") { for (const [bx, top] of [[-9, 2], [0, -10], [9, -4]]) { rrect(g, bx - 3.5, top, 7, 14 - top, 2.5); g.fill(); } }
  if (kind === "mail") { rrect(g, -14, -10, 28, 20, 5); g.stroke(); g.beginPath(); g.moveTo(-13, -8); g.lineTo(0, 2); g.lineTo(13, -8); g.stroke(); }
  if (kind === "box") { g.beginPath(); g.moveTo(0, -14); g.lineTo(13, -7); g.lineTo(13, 8); g.lineTo(0, 15); g.lineTo(-13, 8); g.lineTo(-13, -7); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-13, -7); g.lineTo(0, 0); g.lineTo(13, -7); g.moveTo(0, 0); g.lineTo(0, 15); g.stroke(); }
  g.restore();
}

function chip(g, label, kind) {
  g.save();
  g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 30; g.shadowOffsetY = 14;
  rrect(g, -106, -36, 212, 72, 36); const gl = g.createLinearGradient(0, -36, 0, 36); gl.addColorStop(0, "rgba(255,255,255,.96)"); gl.addColorStop(1, "rgba(255,255,255,.74)"); g.fillStyle = gl; g.fill(); g.shadowColor = "transparent";
  g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.95)"; rrect(g, -105, -35, 210, 70, 35); g.stroke();
  g.lineWidth = 1; g.strokeStyle = "rgba(20,20,20,.07)"; rrect(g, -106, -36, 212, 72, 36); g.stroke();
  icon(g, kind, -66, 0, "rgba(20,20,20,.78)");
  text(g, label, -36, 10, { size: 27, weight: 600, color: INK });
  g.restore();
}

function watch(g, t, shown, spin, ck) {
  g.save(); g.translate(CX, CY);
  // the shadow it casts on the table
  g.save(); g.fillStyle = "rgba(40,25,10,.20)"; g.filter = "blur(26px)"; g.beginPath(); g.ellipse(14, R + 42, R * 0.92, 40, 0, 0, Math.PI * 2); g.fill(); g.restore();
  // case and bezel: brushed metal
  g.save(); g.shadowColor = "rgba(40,25,10,.32)"; g.shadowBlur = 40; g.shadowOffsetY = 20; disc(g, 0, 0, R + 30); g.fillStyle = "#cfcbc3"; g.fill(); g.restore();
  const metal = g.createConicGradient(-0.9, 0, 0);
  [[0, "#fbfaf7"], [0.12, "#bdb8ae"], [0.25, "#f1efe9"], [0.4, "#8e8a82"], [0.55, "#e9e6df"], [0.7, "#a9a49b"], [0.85, "#f6f4ef"], [1, "#fbfaf7"]].forEach(([o, c]) => metal.addColorStop(o, c));
  disc(g, 0, 0, R + 30); g.fillStyle = metal; g.fill();
  g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.9)"; disc(g, 0, 0, R + 29); g.stroke();
  disc(g, 0, 0, R + 4); g.fillStyle = "#2b2a28"; g.fill();                          // the dark inner lip
  const lip = g.createLinearGradient(-R, -R, R, R); lip.addColorStop(0, "rgba(255,255,255,.4)"); lip.addColorStop(0.5, "rgba(255,255,255,0)"); lip.addColorStop(1, "rgba(0,0,0,.4)");
  g.lineWidth = 3; g.strokeStyle = lip; disc(g, 0, 0, R + 4); g.stroke();
  // the dial
  const dial = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R); dial.addColorStop(0, "#fffdf8"); dial.addColorStop(1, "#ebe3d3");
  disc(g, 0, 0, R); g.fillStyle = dial; g.fill();
  // the time that has been eaten: a translucent enamel sector
  if (shown > 0.002) {
    g.save(); disc(g, 0, 0, R - 2); g.clip();
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + shown); g.closePath();
    const en = g.createRadialGradient(0, 0, 20, 0, 0, R); en.addColorStop(0, "rgba(240,90,90,.55)"); en.addColorStop(0.75, "rgba(229,37,43,.9)"); en.addColorStop(1, "rgba(180,18,26,.98)");
    g.fillStyle = en; g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(0, 0, R - 8, -Math.PI / 2, -Math.PI / 2 + shown); g.stroke();
    g.restore();
  }
  // hour bars and minute dots
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = R - (big ? 44 : 24), r2 = R - 14, c = Math.cos(a - Math.PI / 2), s = Math.sin(a - Math.PI / 2);
    g.strokeStyle = big ? "rgba(20,20,20,.9)" : "rgba(20,20,20,.32)"; g.lineWidth = big ? 6 : 2.2; g.lineCap = "round"; g.beginPath(); g.moveTo(c * r1, s * r1); g.lineTo(c * r2, s * r2); g.stroke();
  }
  // hands, with a soft shadow of their own
  const hand = (len, back, w, ang, color) => {
    g.save(); g.rotate(ang); g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 10; g.shadowOffsetX = 5; g.shadowOffsetY = 7;
    g.beginPath(); g.moveTo(-w / 2, back); g.lineTo(-w * 0.28, -len + 14); g.lineTo(0, -len); g.lineTo(w * 0.28, -len + 14); g.lineTo(w / 2, back); g.closePath(); g.fillStyle = color; g.fill(); g.restore();
  };
  hand(118, 26, 17, spin * 0.083, "#1b1a18"); hand(172, 34, 11, spin, "#1b1a18");
  g.save(); g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 8; g.shadowOffsetY = 4; disc(g, 0, 0, 17); const cap = g.createRadialGradient(-5, -6, 2, 0, 0, 17); cap.addColorStop(0, "#fff"); cap.addColorStop(1, "#a8a39a"); g.fillStyle = cap; g.fill(); g.restore();
  disc(g, 0, 0, 6); g.fillStyle = shown > 0.5 ? ORANGE : INK; g.fill();
  // the check, when the time is back
  if (ck > 0) { g.save(); g.scale(ck, ck); g.shadowColor = "rgba(31,157,85,.5)"; g.shadowBlur = 30; g.shadowOffsetY = 10; disc(g, 0, 0, 82); const gg = g.createRadialGradient(-22, -28, 6, 0, 0, 82); gg.addColorStop(0, "#63d68f"); gg.addColorStop(1, GREEN); g.fillStyle = gg; g.fill(); g.shadowColor = "transparent"; check(g, 0, 3, 84, ease.out(seg(ck, 0.25, 1)), "#fff", 15); g.restore(); }
  // the glass over everything: a soft reflection
  g.save(); disc(g, 0, 0, R); g.clip();
  const refl = g.createLinearGradient(-R, -R, R * 0.6, R * 0.7); refl.addColorStop(0, "rgba(255,255,255,.55)"); refl.addColorStop(0.42, "rgba(255,255,255,.10)"); refl.addColorStop(0.43, "rgba(255,255,255,0)");
  g.fillStyle = refl; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, T_OUT, T_OUT + 0.55)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[1150, 800, 820, "rgba(229,37,43,.55)"], [140, 50, 720, "rgba(255,255,255,.10)"], [700, 380, 540, "rgba(229,37,43,.16)"]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  g.fillStyle = "rgba(255,255,255,.04)"; for (let i = 0; i < 1600; i++) g.fillRect(rnd(i) * W, rnd(i + 5000) * H, 1.6, 1.6);   // film grain
  g.save(); g.globalAlpha = A;

  text(g, "¿Qué te quita", 76, 205, { size: 124, weight: 500, color: HEAD, reveal: ease.out5(seg(t, 0.15, 0.95)), track: -3 });
  text(g, "tiempo?", 76, 330, { size: 124, weight: 500, color: HEAD, reveal: ease.out5(seg(t, 0.31, 1.11)), track: -3 });

  const arrive = chores.map((_, i) => T_FLY + i * GAP + 0.7);
  const eaten = arrive.reduce((n, a) => n + ease.out(seg(t, a, a + 0.5)), 0) * SLICE;
  const back = ease.inOut(seg(t, T_BACK, T_BACK + 0.8)), shown = eaten * (1 - back);
  const speed = 1.2 + (eaten / (SLICE * chores.length)) * 7 * (1 - back);
  const pop = ease.out5(seg(t, 0.3, 1.2));
  g.save(); g.translate(CX, CY); g.scale(pop, pop); g.translate(-CX, -CY);
  watch(g, t, shown, t * speed, ease.out5(seg(t, T_CHECK, T_CHECK + 0.5)));
  g.restore();

  // the chores wait in a group, then each one flies into the watch
  chores.forEach(([label, kind], i) => {
    const t0 = T_FLY + i * GAP, k = seg(t, t0, t0 + 0.7), appear = ease.out5(seg(t, 1.0 + i * 0.16, 1.55 + i * 0.16)), s0 = slot(i);
    if (k >= 1 || appear <= 0) return;
    const a = -Math.PI / 2 + SLICE * (i + 0.5), tx = CX + Math.cos(a) * (R * 0.6), ty = CY + Math.sin(a) * (R * 0.6);
    const e = ease.inOut(k), x = lerp(s0.x, tx, e), y = lerp(s0.y, ty, e) - Math.sin(e * Math.PI) * 70, sc = lerp(1, 0.38, ease.in(k));
    const bob = k <= 0 ? Math.sin(t * 1.8 + i * 1.3) * 4 : 0;
    g.save(); g.globalAlpha *= appear * (1 - seg(k, 0.82, 1)); g.translate(x, y + bob + (1 - appear) * 24); g.scale(sc, sc); g.rotate(k > 0 ? (1 - e) * -0.12 : 0);
    chip(g, label, kind); g.restore();
  });

  // the frosted-glass message box
  const bar = ease.out5(seg(t, T_BAR, T_BAR + 0.8));
  if (bar > 0) {
    const bx = 76, by = 640 + (1 - bar) * 50, bw = 600, bh = 108;
    g.save(); g.globalAlpha *= bar;
    g.shadowColor = "rgba(40,20,10,.22)"; g.shadowBlur = 56; g.shadowOffsetY = 26;
    rrect(g, bx, by, bw, bh, 54); const glass = g.createLinearGradient(0, by, 0, by + bh); glass.addColorStop(0, "rgba(255,255,255,.92)"); glass.addColorStop(1, "rgba(255,255,255,.66)"); g.fillStyle = glass; g.fill(); g.shadowColor = "transparent";
    g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.95)"; rrect(g, bx + 1, by + 1, bw - 2, bh - 2, 53); g.stroke();
    g.save(); rrect(g, bx, by, bw, bh, 54); g.clip(); const sheen = g.createLinearGradient(bx, by, bx + bw, by + bh); sheen.addColorStop(0, "rgba(255,255,255,.65)"); sheen.addColorStop(0.35, "rgba(255,255,255,0)"); g.fillStyle = sheen; g.fillRect(bx, by, bw, bh); g.restore();
    const msg = "Cuéntamelo y lo platicamos.", n = Math.floor(msg.length * ease.out(seg(t, T_TYPE, T_TYPE + 1.0)));
    const sent = ease.out(seg(t, T_SEND + 0.2, T_SEND + 0.6));
    text(g, msg.slice(0, n), bx + 44, by + 67, { size: 30, weight: 500, color: INK, alpha: 1 - sent * 0.25 });
    if (!sent && (n < msg.length || Math.floor(t * 2.4) % 2 === 0)) { const w = measure(g, msg.slice(0, n), 30, 500, 0); g.fillStyle = ORANGE; g.fillRect(bx + 48 + w, by + 30, 3, 48); }
    const press = seg(t, T_SEND, T_SEND + 0.3), sc = 1 - 0.1 * Math.sin(press * Math.PI), cx = bx + bw - 58, cy = by + bh / 2;
    g.save(); g.translate(cx, cy); g.scale(sc, sc);
    g.shadowColor = sent ? "rgba(31,157,85,.5)" : "rgba(229,37,43,.6)"; g.shadowBlur = 24; g.shadowOffsetY = 8;
    const ball = g.createRadialGradient(-10, -14, 4, 0, 0, 44);
    if (sent) { ball.addColorStop(0, "#5fd28a"); ball.addColorStop(1, GREEN); } else { ball.addColorStop(0, "#ff7076"); ball.addColorStop(1, "#c8141c"); }
    disc(g, 0, 0, 43); g.fillStyle = ball; g.fill(); g.shadowColor = "transparent";
    g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.ellipse(-8, -19, 23, 10, -0.3, 0, Math.PI * 2); g.fill();
    if (sent > 0.5) check(g, 0, 2, 36, ease.out(seg(sent, 0.5, 1)), "#fff", 7);
    else { g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.moveTo(3, -11); g.lineTo(15, 0); g.lineTo(3, 11); g.stroke(); }
    g.restore(); g.restore();
  }
  // the paper plane leaves for the watch
  const fl = seg(t, T_SEND + 0.1, T_SEND + 0.9);
  if (fl > 0 && fl < 1) {
    const sx = 76 + 600 - 58, sy = 640 + 54, ex = CX, ey = CY, cx = (sx + ex) / 2, cy = Math.min(sy, ey) - 150, u = ease.inOut(fl);
    const bez = (v) => [(1 - v) ** 2 * sx + 2 * (1 - v) * v * cx + v * v * ex, (1 - v) ** 2 * sy + 2 * (1 - v) * v * cy + v * v * ey];
    const [x, y] = bez(u), [x2, y2] = bez(Math.min(1, u + 0.02));
    for (let s = 1; s <= 10; s++) { const [tx, ty] = bez(Math.max(0, u - s * 0.025)); g.fillStyle = `rgba(255,255,255,${0.3 * (1 - s / 10)})`; disc(g, tx, ty, 5 - s * 0.35); g.fill(); }
    g.save(); g.globalAlpha *= 1 - seg(fl, 0.88, 1); g.shadowColor = "rgba(20,20,20,.3)"; g.shadowBlur = 16; g.shadowOffsetY = 8; plane(g, x, y, 36, Math.atan2(y2 - y, x2 - x), "#fff", "rgba(20,20,20,.14)"); g.restore();
  }
  g.restore();
}
