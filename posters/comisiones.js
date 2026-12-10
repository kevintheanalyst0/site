// "Cada comisión, explicada.": one salesperson's statement builds itself line by line, each amount counting up beside the rule that produced it,
// and ends with the total and a green-lime stamp: it matches the sales. Palette: silver grey, graphite and lime.
import { W, H, seg, ease, text, measure, rrect, lerp, disc, check, clamp } from "./lib.js";
export const DURATION = 9;
const BG = "#e6e9ec", INK = "#1b2026", LIME = "#b5ef3a", MUTE = "rgba(27,32,38,.55)", LINE = "rgba(27,32,38,.10)";
const CARD = { x: 690, y: 78, w: 540, h: 690 };
const ROWS = [
  { label: "Ventas netas del mes", tag: "ventas − devoluciones", amount: 153927.35, at: 1.3 },
  { label: "Comisión por categoría", tag: "1.5 % a 4 %", amount: 3508.46, at: 2.3 },
  { label: "Escalón", tag: "+ 1 % arriba de $80 mil", amount: 439.27, at: 3.3 },
  { label: "Bono por meta", tag: "llegó a $100 mil", amount: 600, at: 4.3 },
];
const TOTAL_AT = 5.4, STAMP_AT = 6.5, FADE = 8.3;
const money = (v) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, FADE, 8.85)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const soft = g.createRadialGradient(240, 100, 0, 240, 100, 900); soft.addColorStop(0, "rgba(255,255,255,.7)"); soft.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = soft; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = A;
  text(g, "Cada comisión,", 76, 172, { size: 88, weight: 500, color: INK, reveal: ease.out5(seg(t, 0.15, 0.95)), track: -3 });
  const w = measure(g, "explicada.", 88, 500, -3);
  text(g, "explicada.", 76, 266, { size: 88, weight: 500, color: INK, reveal: ease.out5(seg(t, 0.3, 1.1)), track: -3 });
  const hl = ease.out5(seg(t, 1.0, 1.7)); g.fillStyle = LIME; rrect(g, 70, 282, (w + 12) * hl, 12, 6); g.fill();   // the lime underline

  // the statement
  const rise = ease.out5(seg(t, 0.3, 1.1));
  g.save(); g.globalAlpha *= rise; g.translate(0, (1 - rise) * 50);
  g.shadowColor = "rgba(27,32,38,.22)"; g.shadowBlur = 56; g.shadowOffsetY = 26; rrect(g, CARD.x, CARD.y, CARD.w, CARD.h, 30); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent";
  disc(g, CARD.x + 52, CARD.y + 58, 26); g.fillStyle = INK; g.fill(); text(g, "LR", CARD.x + 52, CARD.y + 68, { size: 22, weight: 700, color: LIME, align: "center" });
  text(g, "Laura Ramírez", CARD.x + 96, CARD.y + 54, { size: 28, weight: 700, color: INK });
  text(g, "Estado de octubre", CARD.x + 96, CARD.y + 82, { size: 18, weight: 500, color: MUTE });
  g.fillStyle = LINE; g.fillRect(CARD.x + 32, CARD.y + 114, CARD.w - 64, 2);

  let y = CARD.y + 168;
  ROWS.forEach((r, i) => {
    const k = ease.out5(seg(t, r.at, r.at + 0.6)), c = ease.out(seg(t, r.at + 0.1, r.at + 0.95));
    const ry = y + i * 100;
    if (k > 0) {
      g.save(); g.globalAlpha *= clamp(k * 1.5); g.translate((1 - k) * 40, 0);
      text(g, r.label, CARD.x + 40, ry, { size: 25, weight: 600, color: INK });
      rrect(g, CARD.x + 40, ry + 16, measure(g, r.tag, 17, 600) + 28, 32, 16); g.fillStyle = "rgba(181,239,58,.55)"; g.fill();
      text(g, r.tag, CARD.x + 54, ry + 39, { size: 17, weight: 600, color: INK });
      text(g, money(r.amount * c), CARD.x + CARD.w - 40, ry + 10, { size: 32, weight: 700, color: INK, align: "right", track: -0.5 });
      g.restore();
      if (i < ROWS.length - 1) { g.fillStyle = LINE; g.fillRect(CARD.x + 32, ry + 62, (CARD.w - 64) * k, 2); }
    }
  });
  // the total
  const tk = ease.out5(seg(t, TOTAL_AT, TOTAL_AT + 0.6)), tc = ease.out(seg(t, TOTAL_AT + 0.1, TOTAL_AT + 1.1)), TOTAL = ROWS.slice(1).reduce((s, r) => s + r.amount, 0);
  if (tk > 0) {
    const ty = CARD.y + CARD.h - 138; g.save(); g.translate(CARD.x + CARD.w / 2, ty + 56); g.scale(0.94 + 0.06 * tk, 0.94 + 0.06 * tk); g.translate(-(CARD.x + CARD.w / 2), -(ty + 56)); g.globalAlpha *= clamp(tk * 1.6);
    rrect(g, CARD.x + 24, ty, CARD.w - 48, 108, 24); g.fillStyle = INK; g.fill();
    text(g, "Total a pagar", CARD.x + 52, ty + 66, { size: 24, weight: 600, color: "rgba(255,255,255,.75)" });
    text(g, money(TOTAL * tc), CARD.x + CARD.w - 52, ty + 72, { size: 50, weight: 700, color: LIME, align: "right", track: -1 });
    g.restore();
  }
  g.restore();

  // the stamp: it matches the sales
  const sk = ease.out5(seg(t, STAMP_AT, STAMP_AT + 0.6));
  if (sk > 0) {
    g.save(); g.translate(76, 462); g.globalAlpha *= clamp(sk * 2); g.scale(0.9 + 0.1 * sk, 0.9 + 0.1 * sk);
    g.shadowColor = "rgba(27,32,38,.2)"; g.shadowBlur = 24; g.shadowOffsetY = 10; rrect(g, 0, 0, 440, 84, 42); g.fillStyle = LIME; g.fill(); g.shadowColor = "transparent";
    disc(g, 44, 42, 22); g.fillStyle = INK; g.fill(); check(g, 44, 43, 17, ease.out(seg(sk, 0.3, 1)), LIME, 4.5);
    text(g, "Cuadra con tus ventas", 84, 53, { size: 30, weight: 700, color: INK });
    g.restore();
    text(g, "Cada peso, con su regla.", 80, 580, { size: 26, weight: 500, color: MUTE, alpha: ease.out(seg(t, STAMP_AT + 0.3, STAMP_AT + 0.9)) });
  }
  g.restore();
}
