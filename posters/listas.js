// "Una sola lista.": the same customer written three ways on nine little cards; each trio slides together into one clean card, the counter
// drops from 316 rows to 121 customers, and a doubtful pair waits for a click: the cursor presses "No" and they stay two customers.
import { W, H, seg, ease, text, measure, rrect, lerp, disc, check, clamp } from "./lib.js";
export const DURATION = 9;
const BG = "#fffafc", INK = "#4a0f2a", WHITE = "#ffffff", PINK = "#ec4f93", SOFT = "rgba(236,79,147,.55)";
const CUSTOMERS = [
  { clean: "Súper Sánchez", sub: "3 filas · 443 555 0142", chips: ["Súper Sánchez", "SUPER SANCHEZ", "Spúer Sánchez"] },
  { clean: "Papelería Luna", sub: "3 filas · 443 555 0177", chips: ["papeleria luna S.A.", "Papelería Luna", "Papelería Lunna"] },
  { clean: "Tienda Flores", sub: "3 filas · 443 555 0119", chips: ["TIENDA FLORES", "Tiedna Flores", "Tienda Flores"] },
];
const CX = 540, CW = 220, CHH = 56, GX = 14;
const chipPos = (ci, k) => ({ x: CX + k * (CW + GX), y: 330 + ci * 92 });
const CARD = { x: 640, w: 470, h: 76, y: [326, 416, 506] };
const T_APPEAR = 0.7, T_MERGE = 2.5, MSTEP = 0.55;

function chip(g, label, x, y, rot, alpha) {
  g.save(); g.globalAlpha *= alpha; g.translate(x + CW / 2, y + CHH / 2); g.rotate(rot);
  g.shadowColor = "rgba(236,79,147,.22)"; g.shadowBlur = 22; g.shadowOffsetY = 10;
  rrect(g, -CW / 2, -CHH / 2, CW, CHH, 16); g.fillStyle = WHITE; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 2; g.strokeStyle = "rgba(236,79,147,.35)"; g.stroke();
  text(g, label, -CW / 2 + 18, 8, { size: 22, weight: 600, color: INK, alpha: 1 });
  g.restore();
}
function clean(g, c, y, k, done) {
  if (k <= 0) return;
  g.save(); g.globalAlpha *= clamp(k * 2); g.translate(CARD.x + CARD.w / 2, y + CARD.h / 2); g.scale(0.92 + 0.08 * k, 0.92 + 0.08 * k); g.translate(-(CARD.x + CARD.w / 2), -(y + CARD.h / 2));
  g.shadowColor = "rgba(236,79,147,.26)"; g.shadowBlur = 30; g.shadowOffsetY = 14; rrect(g, CARD.x, y, CARD.w, CARD.h, 22); g.fillStyle = WHITE; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 2; g.strokeStyle = "rgba(236,79,147,.35)"; g.stroke();
  disc(g, CARD.x + 40, y + CARD.h / 2, 18); g.fillStyle = PINK; g.fill(); check(g, CARD.x + 40, y + CARD.h / 2 + 1, 15, ease.out(seg(done, 0, 1)), "#fff", 3.6);
  text(g, c.clean, CARD.x + 78, y + 36, { size: 30, weight: 700, color: INK, track: -0.5 });
  text(g, c.sub, CARD.x + 78, y + 61, { size: 17, weight: 500, color: SOFT });
  g.restore();
}
function cursor(g, x, y, press) {
  g.save(); g.translate(x, y); g.scale(1 - press * 0.1, 1 - press * 0.1); g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 8; g.shadowOffsetY = 4;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.lineTo(8, 23); g.lineTo(14, 36); g.lineTo(19, 34); g.lineTo(13, 21); g.lineTo(23, 21); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, 8.3, 8.85)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const soft = g.createRadialGradient(1150, 800, 0, 1150, 800, 900); soft.addColorStop(0, "rgba(244,114,182,.20)"); soft.addColorStop(1, "rgba(244,114,182,0)");
  g.fillStyle = soft; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = A;
  text(g, "Una sola", 76, 160, { size: 112, weight: 500, color: INK, reveal: ease.out5(seg(t, 0.15, 0.95)), track: -3 });
  text(g, "lista.", 76, 270, { size: 112, weight: 500, color: PINK, reveal: ease.out5(seg(t, 0.3, 1.1)), track: -3 });

  // the nine cards, three ways of writing each customer
  CUSTOMERS.forEach((c, ci) => {
    const m = seg(t, T_MERGE + ci * MSTEP * 2.2, T_MERGE + ci * MSTEP * 2.2 + 1.0), em = ease.inOut(m);
    c.chips.forEach((label, k) => {
      const appear = ease.out5(seg(t, T_APPEAR + (ci * 3 + k) * 0.07, T_APPEAR + (ci * 3 + k) * 0.07 + 0.6));
      if (appear <= 0 || m >= 1) return;
      const p = chipPos(ci, k), tx = CARD.x + CARD.w / 2 - CW / 2, ty = CARD.y[ci] + (CARD.h - CHH) / 2;
      const rot = (1 - em) * ((k - 1) * 0.05 + (ci - 1) * 0.015) , bob = m <= 0 ? Math.sin(t * 1.6 + ci * 2 + k) * 3 : 0;
      const x = lerp(p.x, tx, em), y = lerp(p.y, ty, em) + bob + (1 - appear) * 28;
      chip(g, label, x, y, rot, appear * (1 - ease.in(seg(m, 0.78, 1))));
    });
    clean(g, c, CARD.y[ci], ease.out5(seg(t, T_MERGE + ci * MSTEP * 2.2 + 0.8, T_MERGE + ci * MSTEP * 2.2 + 1.35)), seg(t, T_MERGE + ci * MSTEP * 2.2 + 1.2, T_MERGE + ci * MSTEP * 2.2 + 1.7));
  });

  // the counter: rows in, customers out
  const prog = ease.inOut(seg(t, T_MERGE, T_MERGE + 2 * MSTEP * 2.2 + 1.6)), n = Math.round(lerp(316, 121, prog));
  const cin = ease.out(seg(t, 1.0, 1.6));
  g.save(); g.globalAlpha *= cin;
  text(g, String(n), 76, 640, { size: 150, weight: 700, color: PINK, track: -5 });
  text(g, prog < 0.5 ? "filas en 5 listas" : "clientes", 80, 690, { size: 30, weight: 600, color: INK, alpha: 0.7 });
  g.restore();

  // the doubtful pair waits for a click
  const pairIn = ease.out5(seg(t, 5.2, 5.9)), decided = seg(t, 6.9, 7.3);
  if (pairIn > 0) {
    g.save(); g.globalAlpha *= pairIn; g.translate(0, (1 - pairIn) * 30);
    const y = 668; chip(g, "Comercial Ortiz", 640, y, -0.012, 1); chip(g, "Comercial Ortega", 640 + CW + 26, y, 0.012, 1);
    const bx = 640 + CW / 2 + 12, by = 596, bw = 330, bh = 54;
    g.globalAlpha *= 1 - ease.in(seg(t, 7.1, 7.5));
    g.shadowColor = "rgba(236,79,147,.25)"; g.shadowBlur = 22; g.shadowOffsetY = 10; rrect(g, bx, by, bw, bh, 27); g.fillStyle = INK; g.fill(); g.shadowColor = "transparent";
    text(g, "¿Son el mismo?", bx + 22, by + 34, { size: 21, weight: 600, color: "#fff" });
    const press = seg(t, 6.55, 6.8);
    rrect(g, bx + 178, by + 9, 52, 36, 18); g.fillStyle = "rgba(255,255,255,.18)"; g.fill(); text(g, "Sí", bx + 204, by + 33, { size: 19, weight: 600, color: "#fff", align: "center" });
    rrect(g, bx + 240, by + 9, 52, 36, 18); g.fillStyle = press > 0 && press < 1 ? "#fff" : "rgba(255,255,255,.92)"; g.fill(); text(g, "No", bx + 266, by + 33, { size: 19, weight: 700, color: INK, align: "center" });
    g.restore();
    const move = ease.inOut(seg(t, 5.9, 6.5));
    if (decided < 1) { g.save(); g.globalAlpha *= pairIn * (1 - decided); cursor(g, lerp(1020, 640 + CW / 2 + 12 + 262, move), lerp(760, 596 + 24, move), Math.sin(press * Math.PI)); g.restore(); }
    const ok = ease.out5(seg(t, 7.2, 7.7));
    if (ok > 0) { g.save(); g.translate(640 + CW + 13, 668 + CHH / 2); g.scale(ok, ok); disc(g, 0, 0, 20); g.fillStyle = PINK; g.fill(); text(g, "≠", 0, 8, { size: 26, weight: 700, color: "#fff", align: "center" }); g.restore(); }
  }
  g.restore();
}
