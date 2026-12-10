// Renders the animated posters frame by frame (deterministic, loops cleanly) and encodes MP4 + WebM + poster JPG.
// Usage: node tools/render-posters.mjs [reporte|cobranza|cuadre|tablero|aviso|contacto]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startServer } from "./serve.mjs";

const FPS = 30, OUT = new URL("../media/", import.meta.url).pathname, TMP = new URL("../tmp/frames/", import.meta.url).pathname;
const names = process.argv[2] ? [process.argv[2]] : ["reporte", "cobranza", "cuadre", "tablero", "aviso", "pedidos", "listas", "comisiones", "contacto"];
const server = await startServer(4303);
const browser = await chromium.launch();
for (const name of names) {
  rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 842 } });
  await page.goto(`http://127.0.0.1:4303/posters/index.html?p=${name}`);
  await page.waitForFunction(() => document.title === "ready", null, { timeout: 20000 });
  const duration = await page.evaluate(() => window.poster.duration);
  const n = Math.round(duration * FPS);
  for (let i = 0; i < n; i++) {
    const url = await page.evaluate((t) => window.poster.render(t), i / FPS);
    writeFileSync(join(TMP, `f${String(i).padStart(4, "0")}.jpg`), Buffer.from(url.split(",")[1], "base64"));
  }
  await page.close();
  const inp = ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(TMP, "f%04d.jpg")];
  execFileSync("ffmpeg", [...inp, "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(OUT, `${name}.mp4`)]);
  execFileSync("ffmpeg", [...inp, "-an", "-c:v", "libvpx-vp9", "-crf", "32", "-b:v", "0", "-row-mt", "1", join(OUT, `${name}.webm`)]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(TMP, `f${String(Math.round(n * 0.62)).padStart(4, "0")}.jpg`), "-q:v", "3", join(OUT, `${name}.jpg`)]);
  console.log("rendered", name, n, "frames");
}
await browser.close(); server.close();
rmSync(TMP, { recursive: true, force: true });
