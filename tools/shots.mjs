// Screenshots (and optional interaction scripts) of the site with Playwright + SwiftShader WebGL.
// Usage: node tools/shots.mjs [name] ; writes tmp/shots/<name>-<size>.png
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { startServer } from "./serve.mjs";

const server = await startServer(4301);
mkdirSync("tmp/shots", { recursive: true });
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const sizes = { desktop: { width: 1260, height: 615 }, mobile: { width: 390, height: 780 } };
for (const [tag, viewport] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: tag === "mobile" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("http://127.0.0.1:4301/index.html?gl");
  await page.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 30000 });
  await page.waitForTimeout(3200);
  await page.screenshot({ path: `tmp/shots/home-${tag}.png` });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await page.mouse.wheel(0, 420);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `tmp/shots/scrolled-${tag}.png` });
  console.log(tag, "errors:", errors.length ? errors.slice(0, 3) : "none");
  await ctx.close();
}
await browser.close(); server.close();
