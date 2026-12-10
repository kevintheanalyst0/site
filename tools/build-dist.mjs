// Builds dist/: only what the public site needs (no tests, tools, raw recordings, node_modules, notes).
// Usage: node tools/build-dist.mjs [--out dist] [--url https://your-site.example]
// With --url the social preview and canonical addresses become absolute (link-preview scrapers need that).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const OUT = resolve(ROOT, arg("--out", "dist"));
const URL_ = arg("--url", "").replace(/\/$/, "");

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const files = ["index.html", "404.html", "favicon.svg", "manifest.webmanifest", "robots.txt", "_headers", "og.png"];
const dirs = ["css", "js", "vendor", "fonts", "data", "icons", "media", "demos"];
for (const f of files) cpSync(join(ROOT, f), join(OUT, f));
for (const d of dirs) cpSync(join(ROOT, d), join(OUT, d), { recursive: true, filter: (p) => !/[\\/]raw([\\/]|$)/.test(p) && !/[\\/]demo[\\/]\./.test(p) });
rmSync(join(OUT, "vendor/VENDOR.md"), { force: true });

if (URL_) {
  let html = readFileSync(join(OUT, "index.html"), "utf8");
  html = html.replace('content="og.png"', `content="${URL_}/og.png"`).replace("</title>", `</title>\n  <link rel="canonical" href="${URL_}/">\n  <meta property="og:url" content="${URL_}/">`);
  writeFileSync(join(OUT, "index.html"), html);
}

const size = (p) => statSync(p).isDirectory() ? readdirSync(p).reduce((s, f) => s + size(join(p, f)), 0) : statSync(p).size;
console.log(`dist ready at ${OUT} (${(size(OUT) / 1048576).toFixed(1)} MB)${URL_ ? `, addresses set to ${URL_}` : ", no site address set (previews will not work until you pass --url)"}`);
