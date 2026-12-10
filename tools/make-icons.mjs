// Makes the PNG icons from favicon.svg and the social preview image from the real site. Usage: node tools/make-icons.mjs
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { startServer } from "./serve.mjs";

mkdirSync("icons", { recursive: true });
const svg = readFileSync("favicon.svg", "utf8");
const server = await startServer(4308);
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:#000}svg{display:block;width:${size}px;height:${size}px}</style>${svg.replace("rx=\"14\"", "rx=\"0\"")}`);   // square: the phone rounds it
  await page.screenshot({ path: `icons/icon-${size}.png` });
  await page.close();
}
// social preview: the home of the site, 1200 x 630
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto("http://127.0.0.1:4308/index.html?gl&quality=0");
await page.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 60000 });
await page.waitForFunction(() => window.__site.intro.fade > 0.999 && window.__site.intro.x < 0.5, null, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: "og.png" });
await browser.close(); server.close();
console.log("icons and og.png written");
