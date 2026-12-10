import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, existsSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const data = JSON.parse(read("data/samples.json"));

test("every card has a unique id and a title; video cards have all three media files", () => {
  const ids = data.cards.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of data.cards) {
    assert.ok(c.title && c.title.length > 3, `${c.id} has a title`);
    if (c.kind === "video") for (const ext of ["mp4", "webm", "jpg"]) assert.ok(existsSync(new URL(`../${c.video}.${ext}`, import.meta.url)), `${c.video}.${ext}`);
    else { assert.equal(c.kind, "cta"); if (c.video) for (const ext of ["mp4", "webm", "jpg"]) assert.ok(existsSync(new URL(`../${c.video}.${ext}`, import.meta.url)), `${c.video}.${ext}`); }
  }
  assert.equal(data.cards.filter((c) => c.kind === "video").length, 8);
});

test("media addresses carry a version, so a changed picture is never served from an old cache", () => {
  assert.match(data.mediaVersion, /^\d{8}[a-z]*$/);
  assert.match(read("js/ui.js"), /\?v=\$\{data\.mediaVersion\}/);
  assert.match(read("js/detail.js"), /\?v=\$\{data\.mediaVersion\}/);
});

test("videos stay light enough to load quickly (under 1.5 MB each)", () => {
  for (const f of readdirSync(new URL("../media/", import.meta.url)).filter((f) => /\.(mp4|webm)$/.test(f))) {
    assert.ok(statSync(new URL(`../media/${f}`, import.meta.url)).size < 1.5e6, f);
  }
});

test("contact details are the published ones", () => {
  assert.equal(data.contact.email, "castillok54@gmail.com");
  assert.equal(data.contact.whatsapp, "524431692514");
  assert.match(data.contact.whatsapp, /^52\d{10}$/);
});

test("customer-facing text follows the positioning rules: no template/catalog wording, no prices, no employer, no job-search talk", () => {
  const text = [read("data/samples.json"), read("js/ui.js"), read("js/ribbon.js"), read("index.html")].join("\n").toLowerCase();
  for (const bad of ["plantilla", "catálogo", "catalogo", "ya armado", "audi", "desemple", "busco trabajo", "$ ", "mxn", "precio de"]) assert.ok(!text.includes(bad), `found "${bad}"`);
});

test("nothing is loaded from other hosts: no http(s) URL in html, css or the data file except link targets", () => {
  const files = ["index.html", "css/site.css", "data/samples.json", "js/main.js", "js/stage.js", "js/ribbon.js", "js/shaders.js", "js/input.js", "js/water.js", "js/detail.js"];
  for (const f of files) {
    const urls = [...read(f).matchAll(/https?:\/\/[^\s"')]+/g)].map((m) => m[0]);
    assert.deepEqual(urls, [], `${f}: ${urls.join(", ")}`);
  }
  // ui.js has the WhatsApp link (clicked, never fetched) and the SVG namespace name (an identifier, not a request)
  const ui = [...read("js/ui.js").matchAll(/https?:\/\/[^\s"'`$)]+/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(ui)].sort(), ["http://www.w3.org/2000/svg", "https://wa.me/"]);
});

test("the content security policy blocks everything but the site itself", () => {
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(read("index.html"))[1];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'/); assert.match(csp, /connect-src 'self'/);
  assert.ok(!/https?:/.test(csp), "no external origin allowed");
});

test("every example with a detail sheet has its text, tags, pictures and a working copy of the sample app", () => {
  for (const c of data.cards.filter((x) => x.kind === "video")) {
    assert.ok(c.detail, `${c.id} has a detail`);
    assert.ok(c.detail.text.length > 80 && c.detail.tags.length >= 2, `${c.id} text and tags`);
    assert.ok(c.detail.tags.map((t) => t.toLowerCase()).includes("datos inventados"), `${c.id} says its data is invented`);
    assert.ok(c.detail.media.length >= 2, `${c.id} has media`);
    for (const m of c.detail.media) {
      const files = m.kind === "video" ? [`${m.src}.mp4`, `${m.src}.webm`] : [m.src];
      for (const f of files) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
    }
    const demo = c.detail.demo.split("?")[0];
    assert.ok(existsSync(new URL(`../${demo}`, import.meta.url)), demo);
    for (const need of ["app/main.js", "src/index.js", "kit/src/core/index.js", "kit/vendor/sheetjs/xlsx.full.min.js"]) assert.ok(existsSync(new URL(`../demos/${c.id}/${need}`, import.meta.url)), `${c.id}/${need}`);
    assert.ok(!existsSync(new URL(`../demos/${c.id}/tests`, import.meta.url)), "no tests shipped inside the copies");
  }
});

test("no key phrase is repeated all over the site: each appears at most twice in everything a visitor can read", () => {
  const text = [read("js/ui.js"), read("js/ribbon.js"), read("data/samples.json")].join("\n").toLowerCase();
  const count = (p) => text.split(p).length - 1;
  for (const phrase of ["qué necesitas", "quita tiempo", "cuéntame tu", "cotizaci", "hablemos", "escríbeme", "a mano"]) {
    assert.ok(count(phrase) <= 2, `"${phrase}" appears ${count(phrase)} times`);
  }
});

test("the head of the page has an icon, a manifest and a social preview, and every file they point to exists", () => {
  const html = read("index.html");
  for (const need of ['rel="icon" href="favicon.svg"', 'rel="apple-touch-icon"', 'rel="manifest"', 'property="og:image"', 'property="og:title"', 'name="twitter:card"', "manifest-src 'self'"]) assert.ok(html.includes(need), need);
  const refs = [...html.matchAll(/(?:href|src|content)="((?:favicon|icons\/|og\.png|manifest|css\/|js\/|vendor\/|fonts\/)[^"]*)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 8, "found the references");
  for (const r of refs) assert.ok(existsSync(new URL(`../${r}`, import.meta.url)), r);
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.short_name, "Cuadra"); assert.equal(manifest.display, "standalone");
  for (const icon of manifest.icons) assert.ok(existsSync(new URL(`../${icon.src}`, import.meta.url)), icon.src);
  assert.ok(manifest.icons.some((i) => i.sizes === "512x512"), "a 512 icon");
});

test("there is a friendly 404 page, a robots file and cache and security headers", () => {
  const nf = read("404.html");
  assert.match(nf, /No encontramos esa página/); assert.match(nf, /href="\/"/);
  assert.ok(existsSync(new URL("../css/404.css", import.meta.url)));
  assert.match(read("robots.txt"), /User-agent: \*/);
  const headers = read("_headers");
  for (const need of ["X-Content-Type-Options: nosniff", "Referrer-Policy: no-referrer", "/media/*", "/fonts/*", "immutable"]) assert.ok(headers.includes(need), need);
});

test("the dist build holds only the public site and can set absolute addresses for link previews", () => {
  const out = new URL("../tmp/dist-test/", import.meta.url).pathname;
  rmSync(out, { recursive: true, force: true });
  execFileSync("node", ["tools/build-dist.mjs", "--out", "tmp/dist-test", "--url", "https://example.test/"], { cwd: new URL("../", import.meta.url).pathname });
  for (const f of ["index.html", "404.html", "manifest.webmanifest", "_headers", "og.png", "favicon.svg", "js/main.js", "demos/cobranza/index.html", "media/reporte.mp4", "media/demo/reporte.mp4", "fonts/hanken-latin.woff2"]) assert.ok(existsSync(out + f), f);
  for (const bad of ["tests", "tools", "node_modules", "posters", "media/raw", "package.json", "README.md", "vendor/VENDOR.md", ".git"]) assert.ok(!existsSync(out + bad), `${bad} must not ship`);
  const html = readFileSync(out + "index.html", "utf8");
  assert.ok(html.includes('content="https://example.test/og.png"') && html.includes('rel="canonical" href="https://example.test/"'), "absolute addresses");
  const size = (p) => (statSync(p).isDirectory() ? readdirSync(p).reduce((s, f) => s + size(p + "/" + f), 0) : statSync(p).size);
  assert.ok(size(out) < 80 * 1048576, `dist is ${(size(out) / 1048576).toFixed(1)} MB`);
  rmSync(out, { recursive: true, force: true });
});
