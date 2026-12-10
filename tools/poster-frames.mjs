// Contact sheet of one poster at several moments, to judge a design without rendering the whole video.
// Usage: node tools/poster-frames.mjs <name> [t1,t2,...]   -> tmp/frames-<name>.png
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
const name = process.argv[2], times = (process.argv[3] || "0.6,2,3.2,4.4,5.6,6.8,7.8,8.6").split(",").map(Number);
const server = await startServer(4306);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 842 } });
const errs = []; page.on("pageerror", (e) => errs.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
await page.goto(`http://127.0.0.1:4306/posters/index.html?p=${name}`);
await page.waitForFunction(() => document.title === "ready", null, { timeout: 20000 }).catch(() => {});
const imgs = [];
for (const t of times) imgs.push(await page.evaluate((x) => window.poster.render(x), t));
await page.setViewportSize({ width: 1280, height: 842 });
await page.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${times.length <= 2 ? 1 : 4},1fr);gap:6px">${imgs.map((u, i) => `<div style="position:relative"><img src="${u}" style="width:100%;display:block"><span style="position:absolute;left:6px;top:4px;color:#0f0;font:12px monospace">${times[i]}s</span></div>`).join("")}</body>`);
await page.setViewportSize({ width: 1800, height: 1000 });
mkdirSync("tmp", { recursive: true });
await page.screenshot({ path: `tmp/frames-${name}.png`, fullPage: true });
console.log(errs.length ? errs : "ok");
await browser.close(); server.close?.();
