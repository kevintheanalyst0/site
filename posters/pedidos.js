// "Control sobre tus pedidos.": boxes drop onto one pallet per supplier and stack up; each pallet gets its tag with the supplier and
// the total, and a green LISTO stamp lands on it. Nothing is sent: the stack is simply ready.
import { W, H, seg, ease, text, measure, rrect, lerp, disc, check, clamp } from "./lib.js";
export const DURATION = 9;
const BG = "#f6cf47", INK = "#1f1a10", ACCENT = "#1d4ed8";
const FLOOR = 770, PW = 330, BW = 92, BH = 70, GAP = 7;
const PALLETS = [
  { x: 250, n: 7, color: "#1e6fe0", name: "Ferretera Montaña", total: "$20,139" },
  { x: 640, n: 4, color: "#1f9d55", name: "Bebidas Cumbre", total: "$9,890" },
  { x: 1030, n: 9, color: "#e5352b", name: "Papelera Los Reyes", total: "$16,289" },
];
const T0 = 1.0, STEP = 0.13;
let order = 0; for (const p of PALLETS) { p.first = order; order += p.n; p.last = p.first + p.n - 1; }
const landAt = (i) => T0 + i * STEP + 0.4;
const boxPos = (p, i) => {            // rest position of the i-th box of a pallet: 3 per row, rows going up
  const col = i % 3, row = Math.floor(i / 3), perRow = Math.min(3, p.n - row * 3);
  const rowW = perRow * BW + (perRow - 1) * GAP;
  return { x: p.x - rowW / 2 + col * (BW + GAP), y: FLOOR - 40 - (row + 1) * BH - row * 3 };
};

function pallet(g, cx) {
  g.fillStyle = "rgba(42,33,24,.12)"; g.beginPath(); g.ellipse(cx, FLOOR + 6, PW * 0.58, 12, 0, 0, Math.PI * 2); g.fill();
  const x = cx - PW / 2;
  g.fillStyle = "#a87a45"; for (const fx of [x + 8, cx - 18, x + PW - 44]) { rrect(g, fx, FLOOR - 26, 36, 26, 3); g.fill(); }
  rrect(g, x, FLOOR - 40, PW, 15, 4); g.fillStyle = "#c79a5f"; g.fill();
  g.fillStyle = "rgba(0,0,0,.12)"; for (const nx of [x + 30, x + PW / 2, x + PW - 30]) { disc(g, nx, FLOOR - 32, 2.2); g.fill(); }
}
function box(g, x, y, color, squash = 0) {
  g.save(); g.translate(x + BW / 2, y + BH); g.scale(1 + squash * 0.07, 1 - squash * 0.1); g.translate(-BW / 2, -BH);
  const grad = g.createLinearGradient(0, 0, 0, BH); grad.addColorStop(0, "#e2b676"); grad.addColorStop(1, "#cf9a55");
  rrect(g, 0, 0, BW, BH, 5); g.fillStyle = grad; g.fill();
  g.fillStyle = "rgba(255,255,255,.28)"; rrect(g, BW / 2 - 8, 0, 16, BH, 0); g.fill();       // tape
  g.fillStyle = color; rrect(g, 10, BH - 28, 28, 18, 3); g.fill();                              // the supplier's colour on a label
  g.fillStyle = "rgba(255,255,255,.75)"; rrect(g, 15, BH - 23, 18, 3.5, 1.7); g.fill(); rrect(g, 15, BH - 16, 12, 3.5, 1.7); g.fill();
  g.strokeStyle = "rgba(42,33,24,.16)"; g.lineWidth = 1.5; rrect(g, 0, 0, BW, BH, 5); g.stroke();
  g.restore();
}
function tag(g, p, k) {
  if (k <= 0) return;
  const w = 296, h = 108, x = p.x - w / 2, y = 340;
  g.save(); g.translate(p.x, y + h / 2); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); g.globalAlpha *= clamp(k * 1.6); g.translate(-p.x, -(y + h / 2));
  g.shadowColor = "rgba(42,33,24,.22)"; g.shadowBlur = 28; g.shadowOffsetY = 12;
  rrect(g, x, y, w, h, 20); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent";
  g.save(); rrect(g, x, y, w, h, 20); g.clip(); g.fillStyle = p.color; g.fillRect(x, y, 10, h); g.restore();
  text(g, p.name, x + 32, y + 40, { size: 24, weight: 600, color: "rgba(42,33,24,.62)", alpha: 1 });
  text(g, p.total, x + 32, y + 90, { size: 48, weight: 700, color: INK, track: -1 });
  g.restore();
}
function stamp(g, p, k) {
  if (k <= 0) return;
  const x = p.x + 122, y = 340 + 108 + 8, s = lerp(1.8, 1, ease.out5(k));
  g.save(); g.globalAlpha *= clamp(k * 3); g.translate(x, y); g.rotate(-0.16); g.scale(s, s);
  g.shadowColor = "rgba(31,157,85,.45)"; g.shadowBlur = 18; g.shadowOffsetY = 6;
  rrect(g, -62, -22, 124, 44, 22); g.fillStyle = "#1f9d55"; g.fill(); g.shadowColor = "transparent";
  check(g, -38, 1, 16, ease.out(seg(k, 0.25, 0.8)), "#fff", 4);
  text(g, "LISTO", -14, 8, { size: 22, weight: 700, color: "#fff", track: 2 });
  g.restore();
}

export function draw(g, t) {
  const A = ease.out(seg(t, 0, 0.5)) * (1 - ease.in(seg(t, 8.3, 8.85)));
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const soft = g.createRadialGradient(640, 500, 80, 640, 500, 900); soft.addColorStop(0, "rgba(255,246,200,.6)"); soft.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = soft; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = A;

  text(g, "Control sobre", 76, 150, { size: 108, weight: 500, color: INK, reveal: ease.out5(seg(t, 0.15, 0.95)), track: -3 });
  text(g, "tus pedidos.", 76, 252, { size: 108, weight: 500, color: ACCENT, reveal: ease.out5(seg(t, 0.3, 1.1)), track: -3 });

  g.strokeStyle = "rgba(31,26,16,.22)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, FLOOR + 14); g.lineTo(W, FLOOR + 14); g.stroke();
  PALLETS.forEach((p, pi) => {
    const rise = ease.out5(seg(t, 0.4 + pi * 0.12, 1.1 + pi * 0.12));
    g.save(); g.globalAlpha *= rise; g.translate(0, (1 - rise) * 40); pallet(g, p.x); g.restore();
    for (let i = 0; i < p.n; i++) {
      const gi = p.first + i, t0 = T0 + gi * STEP, k = seg(t, t0, t0 + 0.4);
      if (k <= 0) continue;
      const r = boxPos(p, i), fall = ease.in(k), since = t - landAt(gi);
      const y = r.y - (1 - fall) * 330 - (since > 0 ? Math.max(0, Math.sin(since * 22)) * 9 * Math.exp(-since * 9) : 0);
      const sq = since > 0 ? Math.max(0, Math.sin(since * 22)) * Math.exp(-since * 9) : 0;
      g.save(); g.globalAlpha *= clamp(k * 5) * clamp((y + 80) / 120); box(g, r.x, y, p.color, sq); g.restore();
    }
    const done = landAt(p.last) + 0.1;
    tag(g, p, ease.out5(seg(t, done, done + 0.55)));
    stamp(g, p, ease.out(seg(t, 5.0 + pi * 0.35, 5.45 + pi * 0.35)));
  });
  g.restore();
}
