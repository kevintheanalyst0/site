// The detail sheet of the dashboard card must show what its title promises: the dashboard on a phone. This records a walk-through with a
// phone-sized touch browser, wraps it in a phone frame (video, MP4 + WebM + poster) and makes two pictures with phones side by side.
// Needs ../dashboards served by its own tools (started here), Playwright and ffmpeg. Usage: node tools/make-phone-media.mjs
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readdirSync, renameSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../../dashboards/kit/tools/serve.mjs";

const SITE = fileURLToPath(new URL("../", import.meta.url));
const OUT_DEMO = join(SITE, "media/demo"), OUT_DETAIL = join(SITE, "media/detail"), TMP = join(SITE, "tmp/phone");
const reuse = process.argv.includes("--reuse") && existsSync(join(TMP, "raw.webm"));   // keep the last recording while tuning the frame
if (!reuse) rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true }); mkdirSync(OUT_DETAIL, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await startServer(4415, "127.0.0.1", { root: resolve(SITE, "../dashboards") + "/" });
const URL_APP = "http://127.0.0.1:4415/index.html?sample";
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const FINGER = () => {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.style.cssText = "position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(23,32,27,.45);box-shadow:0 2px 8px rgba(0,0,0,.25);z-index:2147483647;pointer-events:none;opacity:0;transition:opacity .2s";
    document.documentElement.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; c.style.opacity = "1"; }, true);
  });
};
const phoneCtx = (extra = {}) => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: false, ...extra });
const tap = async (page, sel, { pause = 900, nth = 0 } = {}) => {
  const el = page.locator(sel).nth(nth); await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 }); await sleep(160); await el.click(); await sleep(pause);
};
const swipe = async (page, dy, steps = 8) => { await page.mouse.move(200, 500); for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await sleep(70); } };

// ---------- 1. the walk-through on a phone ----------
if (!reuse) {
  const ctx = await phoneCtx({ recordVideo: { dir: TMP, size: { width: 390, height: 844 } } });
  await ctx.addInitScript(FINGER);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  await page.goto(URL_APP); await page.waitForSelector(".kit-kpi", { timeout: 30000 }); await sleep(2200);
  await tap(page, '.db-period-btns [data-period="mes-pasado"]', { pause: 1500 });
  await tap(page, '.db-period-btns [data-period="mes"]', { pause: 1300 });
  await swipe(page, 640); await sleep(1100); await swipe(page, -640, 6); await sleep(500);
  await tap(page, "button.kit-btn:has-text('Filtros')", { pause: 1100 });
  await tap(page, '.kit-drawer button.kit-slicer-item:has-text("Zamora")', { pause: 1100 });
  await tap(page, '.kit-drawer button:has-text("Listo")', { pause: 1500 });
  await swipe(page, 640); await sleep(1000); await swipe(page, -640, 6); await sleep(400);
  await tap(page, '.kit-tab[data-page="sucursales"]', { pause: 1700 });
  await tap(page, '.kit-tab[data-page="vendedores"]', { pause: 1700 });
  await tap(page, '.kit-tab[data-page="resumen"]', { pause: 800 });
  await tap(page, ".kit-chip button", { pause: 1400 });
  await ctx.close();
  const raw = join(TMP, readdirSync(TMP).find((f) => f.endsWith(".webm"))); renameSync(raw, join(TMP, "raw.webm"));
}

// ---------- 2. the phone frame, the background, the pictures ----------
const BAND = 26, SW = 277, SH = 600, VW = 1280, VH = 720, X = Math.round((VW - SW) / 2), Y = Math.round((VH - SH) / 2);
const bgCss = "background:radial-gradient(900px 520px at 50% 55%,rgba(52,199,140,.26),rgba(52,199,140,0) 70%),radial-gradient(700px 400px at 12% 0%,rgba(190,255,225,.08),rgba(0,0,0,0) 70%),linear-gradient(#0f1f19,#08110d)";
const frameCss = (w, h, r) => `box-shadow:0 0 0 8px #06090a,0 0 0 9px #3a414c,0 0 0 20px #b5bcc7,0 0 0 21px #eef1f5,0 0 0 22px #7c8492;border-radius:${r}px;width:${w}px;height:${h}px;position:absolute;`;
const island = (w) => `<div style="position:absolute;left:${w / 2 - 38}px;top:10px;width:76px;height:22px;border-radius:11px;background:#06090a"></div>`;
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
await page.setContent(`<body style="margin:0;width:${VW}px;height:${VH}px;${bgCss};overflow:hidden"><div style="${frameCss(SW, SH, 44)}left:${X}px;top:${Y}px;filter:drop-shadow(0 40px 50px rgba(0,0,0,.55))"></div></body>`);
await page.screenshot({ path: join(TMP, "bg.png") });
await page.setContent(`<body style="margin:0;width:${VW}px;height:${VH}px;background:transparent;overflow:hidden"><div style="${frameCss(SW, SH, 44)}left:${X}px;top:${Y}px">${island(SW)}</div></body>`);
await page.screenshot({ path: join(TMP, "frame.png"), omitBackground: true });
const enc = (out, ext) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", join(TMP, "bg.png"), "-ss", "1.0", "-i", join(TMP, "raw.webm"), "-loop", "1", "-i", join(TMP, "frame.png"),
  "-filter_complex", `[1:v]scale=${SW}:${SH - BAND}:flags=lanczos[v];[0:v]drawbox=x=${X}:y=${Y}:w=${SW}:h=${BAND}:color=0xf5f5f7:t=fill[b];[b][v]overlay=${X}:${Y + BAND}:shortest=1[a];[a][2:v]overlay=0:0:format=auto,fps=30,format=yuv420p[o]`, "-map", "[o]", "-an", "-shortest", "-t", "34", ...(ext === "mp4" ? ["-c:v", "libx264", "-preset", "slow", "-crf", "24", "-movflags", "+faststart"] : ["-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1"]), out]);
enc(join(OUT_DEMO, "tablero.mp4"), "mp4"); enc(join(OUT_DEMO, "tablero.webm"), "webm");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "3.5", "-i", join(OUT_DEMO, "tablero.mp4"), "-frames:v", "1", "-q:v", "3", join(OUT_DEMO, "tablero.jpg")]);
console.log("video done");

// the phone screens for the pictures
const shots = {};
{
  const ctx = await phoneCtx(); const p = await ctx.newPage();
  await p.goto(URL_APP); await p.waitForSelector(".kit-kpi", { timeout: 30000 }); await sleep(2500);
  await p.screenshot({ path: join(TMP, "s-resumen.png") });
  await p.click('.kit-tab[data-page="sucursales"]'); await sleep(1500); await p.screenshot({ path: join(TMP, "s-sucursales.png") });
  await p.click('.kit-tab[data-page="vendedores"]'); await sleep(1500); await p.screenshot({ path: join(TMP, "s-vendedores.png") });
  await p.click('.kit-tab[data-page="resumen"]'); await sleep(600); await p.click("button.kit-btn:has-text('Filtros')"); await sleep(1300); await p.screenshot({ path: join(TMP, "s-filtros.png") });
  await ctx.close();
}
const scene = async (file, a, b, la, lb) => {
  const PW = 323, PH = 700, GAP = 120, left = Math.round((1280 - (PW * 2 + GAP)) / 2), top = 96;
  const phone = (x, img, label) => `<div style="${frameCss(PW, PH, 46)}left:${x}px;top:${top}px;overflow:visible;filter:drop-shadow(0 36px 44px rgba(0,0,0,.5))"><div style="position:absolute;inset:0;border-radius:46px;overflow:hidden;background:#f3f5f2"><img src="data:image/png;base64,${readFileSync(join(TMP, img)).toString("base64")}" style="position:absolute;left:0;top:34px;width:100%;height:calc(100% - 34px);object-fit:cover;object-position:top"></div>${island(PW)}</div>
    <div style="position:absolute;left:${x - 20}px;width:${PW + 40}px;top:${top + PH + 56}px;display:flex;justify-content:center"><span style="font:600 26px Hanken Grotesk,system-ui,sans-serif;color:#fff;padding:14px 30px;border-radius:999px;background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.08));border:1.5px solid rgba(255,255,255,.34)">${label}</span></div>`;
  const pg = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await pg.setContent(`<body style="margin:0;width:1280px;height:1000px;${bgCss};overflow:hidden;position:relative">${phone(left, a, la)}${phone(left + PW + GAP, b, lb)}</body>`);
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(TMP, file.replace(".jpg", ".png")) });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(TMP, file.replace(".jpg", ".png")), "-q:v", "3", join(OUT_DETAIL, file)]);
  await pg.close();
};
await scene("tablero-1.jpg", "s-resumen.png", "s-sucursales.png", "Resumen", "Sucursales");
await scene("tablero-2.jpg", "s-filtros.png", "s-vendedores.png", "Filtros", "Vendedores");
console.log("pictures done");
await browser.close(); server.close?.();
