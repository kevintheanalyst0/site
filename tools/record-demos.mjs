// Records a short scripted walk-through of each sample app (invented data only) with Playwright, then encodes
// MP4 + WebM + a poster frame with ffmpeg. They go to media/demo/ and are shown inside each example's detail sheet;
// the pictures on the cards themselves are the animated posters (tools/render-posters.mjs).
// Usage: start the three samples (see README), then `npm run videos [reporte|cobranza|cuadre]`.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const W = 1280, H = 720;
const OUT = new URL("../media/demo/", import.meta.url).pathname;   // real walk-throughs, kept for the detail sheets
const RAW = join(OUT, "raw");
mkdirSync(RAW, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CURSOR = () => {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.style.cssText = "position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(0,0,0,.28);border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45);z-index:2147483647;pointer-events:none";
    document.documentElement.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, true);
  });
};

async function glide(page, x, y, steps = 28) { await page.mouse.move(x, y, { steps }); await sleep(120); }
async function clickEl(page, selector, { nth = 0, pause = 900 } = {}) {
  const el = page.locator(selector).nth(nth);
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  await glide(page, b.x + Math.min(b.width / 2, 260), b.y + b.height / 2);
  await el.click();
  await sleep(pause);
}
async function wheel(page, dy, steps = 8, gap = 70) { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await sleep(gap); } }

const SCRIPTS = {
  // weekly report: two weeks, then down to the rankings and back up
  reporte: { url: "http://127.0.0.1:4410/index.html?sample", ready: ".rp-top h1", async run(page) {
    await sleep(1800); await glide(page, 420, 380); await glide(page, 700, 420); await sleep(600);
    await page.selectOption(".rp-select", { index: 3 }); await sleep(1500);
    await page.selectOption(".rp-select", { index: 7 }); await sleep(1500);
    await glide(page, 640, 500); await wheel(page, 520); await sleep(1200); await wheel(page, 400); await sleep(1100);
    await wheel(page, -920, 12); await sleep(700);
    await page.selectOption(".rp-select", { index: 0 }); await sleep(1300);
  } },
  // collections: filter by overdue bucket, open a customer and its message
  cobranza: { url: "http://127.0.0.1:4411/index.html?sample", ready: ".cb-top h1", async run(page) {
    await sleep(1700); await glide(page, 520, 330);
    await clickEl(page, '.cb-bucket-table tr[data-bucket="d61_90"]', { pause: 1600 });
    await clickEl(page, '.cb-bucket-table tr[data-bucket="d61_90"]', { pause: 900 });
    await wheel(page, 600); await sleep(500);
    await clickEl(page, "tr.row", { nth: 1, pause: 1800 });
    await wheel(page, 380); await sleep(1800);
    await wheel(page, -980, 12); await sleep(600);
  } },
  // dashboard: this month, a branch, the goal turning off with a category filter, other pages
  tablero: { url: "http://127.0.0.1:4413/index.html?sample", ready: ".kit-kpi", async run(page) {
    await sleep(1900); await glide(page, 620, 300);
    await clickEl(page, '.db-period-btns [data-period="3-meses"]', { pause: 1700 });
    await clickEl(page, '.db-period-btns [data-period="mes"]', { pause: 1300 });
    await wheel(page, 520); await sleep(900); await wheel(page, -520, 6); await sleep(500);
    await clickEl(page, '.kit-tab[data-page="sucursales"]', { pause: 1500 });
    await clickEl(page, 'tr.db-pick[data-branch="Zamora"]', { pause: 1900 });
    await clickEl(page, '.kit-tab[data-page="resumen"]', { pause: 2000 });
    await clickEl(page, ".kit-chip button", { pause: 1200 });
    await clickEl(page, '.kit-tab[data-page="vendedores"]', { pause: 1700 });
    await clickEl(page, "tr.db-pick", { nth: 1, pause: 1800 });
    await clickEl(page, '.kit-tab[data-page="resumen"]', { pause: 1800 });
  } },
  // expiry: the lanes, another day, a search, the stock below its minimum, the email as it would arrive
  aviso: { url: "http://127.0.0.1:4414/index.html?sample", ready: ".ex-lanes", async run(page) {
    await sleep(1800); await glide(page, 620, 330);
    await wheel(page, 380); await sleep(900); await wheel(page, -380, 6); await sleep(500);
    await page.fill(".ex-date", "2026-12-01"); await sleep(1700);
    await page.fill(".ex-date", "2027-01-20"); await sleep(1700);
    await page.fill(".ex-date", "2026-11-15"); await sleep(1400);
    await clickEl(page, 'input[type="search"]', { pause: 400 }); await page.keyboard.type("seguro", { delay: 120 }); await sleep(1500);
    await page.fill('input[type="search"]', ""); await sleep(600);
    await wheel(page, 900); await sleep(900);
    await clickEl(page, ".ex-more .kit-btn", { pause: 1500 });
    await wheel(page, 900); await sleep(1800); await wheel(page, -1700, 12); await sleep(600);
  } },
  // purchase orders: the supplier cards, how a quantity was reached, another margin, the table, the data warnings
  pedidos: { url: "http://127.0.0.1:4416/index.html?sample", ready: ".po-order", async run(page) {
    await sleep(1800); await glide(page, 620, 330);
    await wheel(page, 420); await sleep(900); await wheel(page, -420, 6); await sleep(500);
    await clickEl(page, ".po-line .po-link", { pause: 2200 });
    await clickEl(page, ".po-order-actions .kit-btn", { pause: 1300 });
    await page.selectOption('select[aria-label="Días de margen"]', "14"); await sleep(1900);
    await page.selectOption('select[aria-label="Días de margen"]', "7"); await sleep(1300);
    await clickEl(page, '.kit-tab[data-page="producto"]', { pause: 2000 });
    await wheel(page, 500); await sleep(900); await wheel(page, -500, 6); await sleep(400);
    await clickEl(page, '.kit-tab[data-page="avisos"]', { pause: 2400 });
    await clickEl(page, '.kit-tab[data-page="pedidos"]', { pause: 1400 });
  } },
  // clean lists: the doubtful cases one by one, undo, the master list with where every value came from, the change log
  listas: { url: "http://127.0.0.1:4417/index.html?sample", ready: ".cl-pair", async run(page) {
    await sleep(2000); await glide(page, 620, 330);
    await clickEl(page, ".cl-actions .kit-btn >> text=Sí, son el mismo", { pause: 1600 });
    await clickEl(page, ".cl-actions .kit-btn >> text=No, son distintos", { pause: 1500 });
    await clickEl(page, ".cl-undo .cl-link", { pause: 1500 });
    await clickEl(page, ".cl-actions .kit-btn >> text=Sí, son el mismo", { pause: 1500 });
    await clickEl(page, '.kit-tab[data-page="maestra"]', { pause: 1800 });
    await clickEl(page, ".cl-row.merged", { nth: 2, pause: 2200 });
    await clickEl(page, '.kit-tab[data-page="cambios"]', { pause: 2300 });
    await wheel(page, 500); await sleep(900); await wheel(page, -500, 6); await sleep(500);
    await clickEl(page, '.kit-tab[data-page="revisar"]', { pause: 1600 });
  } },
  // commissions: the month's summary, a statement line by line, another month, the rules changing the numbers
  comisiones: { url: "http://127.0.0.1:4418/index.html?sample", ready: ".cm-pick", async run(page) {
    await sleep(1900); await glide(page, 620, 330);
    await clickEl(page, ".cm-pick", { nth: 2, pause: 2000 });
    await wheel(page, 520); await sleep(1500); await wheel(page, -520, 6); await sleep(500);
    await page.selectOption('select[aria-label="Mes"]', "2026-09"); await sleep(1800);
    await clickEl(page, '.kit-tab[data-page="reglas"]', { pause: 1500 });
    const f = page.locator('.cm-rule-row[data-category="Ferretería"] input'); await f.scrollIntoViewIfNeeded(); const b = await f.boundingBox(); await glide(page, b.x + b.width / 2, b.y + b.height / 2);
    await f.fill("7"); await f.press("Tab"); await sleep(1700); await f.fill("4"); await f.press("Tab"); await sleep(1200);
    await clickEl(page, '.kit-tab[data-page="resumen"]', { pause: 1700 });
  } },
  // bank: what needs review, why, then the matched list and the charges
  cuadre: { url: "http://127.0.0.1:4412/index.html?sample", ready: ".rc-top h1", async run(page) {
    await sleep(1700); await glide(page, 600, 300);
    await wheel(page, 460); await sleep(700);
    await clickEl(page, 'tr.row[data-kind="review"]', { pause: 2200 });
    await clickEl(page, 'tr.row[data-kind="nobook"]', { pause: 1700 });
    await clickEl(page, ".kit-tab >> text=Cuadrados", { pause: 1500 });
    await clickEl(page, "tr.row", { nth: 3, pause: 1700 });
    await clickEl(page, ".kit-tab >> text=Cargos", { pause: 1700 });
    await wheel(page, -460, 8); await sleep(600);
  } },
};

const only = process.argv[2];
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [name, spec] of Object.entries(SCRIPTS)) {
  if (only && only !== name) continue;
  rmSync(RAW, { recursive: true, force: true }); mkdirSync(RAW, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: RAW, size: { width: W, height: H } } });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  await page.goto(spec.url);
  await page.waitForSelector(spec.ready, { timeout: 20000 });
  await spec.run(page);
  await ctx.close();
  const raw = join(RAW, readdirSync(RAW).find((f) => f.endsWith(".webm")));
  renameSync(raw, join(RAW, `${name}.webm`));
  const src = join(RAW, `${name}.webm`);
  // skip the blank first second; keep it as one clean loop
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.0", "-i", src, "-an", "-vf", "fps=30,scale=1280:720", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(OUT, `${name}.mp4`)]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.0", "-i", src, "-an", "-vf", "fps=30,scale=1280:720", "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", join(OUT, `${name}.webm`)]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "3.0", "-i", src, "-frames:v", "1", "-q:v", "3", join(OUT, `${name}.jpg`)]);
  console.log("recorded", name);
}
await browser.close();
