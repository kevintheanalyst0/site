// Real-browser checks (Playwright, SwiftShader WebGL): npm run browser-test
import { chromium } from "playwright";
import { startServer } from "../tools/serve.mjs";

const server = await startServer(4302);
const base = "http://127.0.0.1:4302/index.html";
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const results = [];
const test = async (name, fn) => { try { const d = await fn(); results.push({ name, ok: true, d }); } catch (e) { results.push({ name, ok: false, d: String(e.message).slice(0, 300) }); } };
const assert = (c, m) => { if (!c) throw new Error(m); };
// the software renderer is slow and uneven, so wait for the condition instead of for a fixed time
const until = (pg, fn, arg, ms = 20000) => pg.waitForFunction(fn, arg, { timeout: ms }).catch(() => null);
// the row loops, so before clicking a card bring it to the middle (wherever the earlier tests left the row)
// every test starts from a clean page: if an earlier test failed halfway, close whatever it left open
const ensureClean = async (pg) => {
  for (let i = 0; i < 3; i++) {
    const open = await pg.evaluate(() => window.__site.detail.isOpen() || ["sheet-profile", "sheet-contact"].some((id) => getComputedStyle(document.getElementById(id)).visibility === "visible"));
    if (!open) break;
    await pg.keyboard.press("Escape");
    await pg.waitForTimeout(1800);
  }
  await until(pg, () => !window.__site.detail.isOpen() && window.__site.ribbon.strength > 0.999, null, 30000);
};
const centreCard = async (pg, id) => {
  await ensureClean(pg);
  await pg.evaluate((cardId) => {
    const k = window.__site, els = [...document.querySelectorAll(".card")], i = els.findIndex((e) => e.dataset.id === cardId), p = k.pitch(), T = els.length * p;
    const want = i * p + Math.round((k.scroller.current - i * p) / T) * T;
    k.scroller.target = k.scroller.current = want;
  }, id);
  await pg.waitForTimeout(500);
};

const ctx = await browser.newContext({ viewport: { width: 1260, height: 615 } });
const page = await ctx.newPage();
const requests = [], errors = [];
page.on("request", (r) => requests.push(r.url()));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${base}?gl`);
await page.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 40000 });
await page.waitForTimeout(2500);

await test("the stage boots: a canvas, nine cards, nine videos playing", async () => {
  assert(await page.locator("#gl").count() === 1, "canvas");
  assert(await page.locator(".card").count() === 9, "cards");
  const playing = await page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused && v.currentTime > 0).length);
  assert(playing === 9, `${playing} videos playing`);
  return "9 cards, 9 videos";
});

await test("water: the pointer makes waves, they die out, the water switches itself off and wipes the leftovers", async () => {
  assert(await page.evaluate(() => window.__site.water.supported()), "the machine supports the water");
  assert(await page.evaluate(() => window.__site.water.peak()) < 0.001, "calm water to begin with");
  await page.mouse.move(250, 320);
  for (let i = 0; i < 22; i++) { await page.mouse.move(250 + i * 30, 320 + Math.sin(i / 3) * 40); await page.waitForTimeout(30); }
  const peak = await page.evaluate(() => window.__site.water.peak());
  assert(peak > 0.01, `waves after a stroke (peak ${peak.toFixed(3)})`);
  assert(await page.evaluate(() => window.__site.water.active), "post pass active");
  await page.evaluate(() => window.__site.water.advance(200));
  await until(page, () => !window.__site.water.active);
  assert(!(await page.evaluate(() => window.__site.water.active)), "switched itself off after the waves died");
  const left = await page.evaluate(() => window.__site.water.peak());
  assert(left < 0.001, `leftovers wiped (peak ${left})`);
  return `peak ${peak.toFixed(2)} -> ${left}`;
});

await test("the wheel moves the row and it settles on a whole card", async () => {
  const before = await page.evaluate(() => window.__site.scroller.current);
  await page.mouse.move(630, 300); await page.mouse.wheel(0, 380);
  await page.waitForTimeout(800);
  await until(page, () => { const k = window.__site.scroller; return Math.abs(k.velocity) < 0.03 && Math.abs(k.target - k.current) < 8; });
  const s = await page.evaluate(() => ({ cur: window.__site.scroller.current, pitch: window.__site.pitch(), v: window.__site.scroller.velocity }));
  assert(s.cur > before + 100, `moved ${before} -> ${s.cur}`);
  const off = Math.abs(s.cur / s.pitch - Math.round(s.cur / s.pitch)) * s.pitch;
  assert(off < 40, `settled on a card (off by ${off.toFixed(1)}px)`);
  assert(Math.abs(s.v) < 0.06, `velocity back to rest ${s.v}`);
  return `scroll ${Math.round(before)} -> ${Math.round(s.cur)}`;
});

await test("the row loops: scrolling far forward and far back never leaves the middle empty", async () => {
  for (const jump of [9.37, -23.61, 40.5]) {
    await page.evaluate((j) => { const s = window.__site; s.scroller.target += j * s.pitch(); s.scroller.current = s.scroller.target; }, jump);
    await page.waitForTimeout(350);
    const m = await page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll(".card")].map((el) => { const r = el.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - W / 2); }); });
    const pitch = await page.evaluate(() => window.__site.pitch());
    assert(Math.min(...m) < pitch / 2 + 2, `no card near the centre after jumping ${jump} cards (${m.map(Math.round)})`);
    assert(m.filter((d) => d < 1260 * 0.75).length >= 3, "at least three cards on screen");
  }
  return "3 long jumps, always filled";
});

await test("dragging with the pointer moves the row too", async () => {
  const before = await page.evaluate(() => window.__site.scroller.current);
  await page.mouse.move(800, 300); await page.mouse.down(); await page.mouse.move(500, 300, { steps: 12 }); await page.mouse.up();
  await page.waitForTimeout(2200);
  const after = await page.evaluate(() => window.__site.scroller.current);
  assert(after !== before, "moved by dragging");
  return `${Math.round(before)} -> ${Math.round(after)}`;
});

await test("a card opens into its detail sheet: address, text, pictures, then Esc closes it again", async () => {
  await centreCard(page, "cobranza"); await page.click('.card[data-id="cobranza"]', { position: { x: 200, y: 150 } });
  await until(page, () => window.__site.detail.isOpen() && window.__site.ribbon.items.find((i) => i.card.id === "cobranza").focus > 0.999, null, 30000);
  assert((await page.evaluate(() => location.hash)) === "#/ejemplo/cobranza", "address changed");
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("detail")).visibility === "visible"), "sheet visible");
  const info = await page.evaluate(() => ({ title: document.getElementById("detail-title").textContent, pills: [...document.querySelectorAll("#detail .pill")].map((p) => p.textContent), placeholders: document.querySelectorAll("#detail .m").length, planes: window.__site.detail.planesCount?.() ?? -1, strength: window.__site.ribbon.strength, dim: window.__site.ribbon.dim, rowInert: document.querySelector(".row").inert }));
  assert(info.title === "Cobros al día", info.title);
  assert(info.pills.join() === "Ejemplo,Datos inventados,2026", info.pills.join());
  assert(info.placeholders === 3, `${info.placeholders} pictures`);
  assert(info.strength < 0.01 && info.dim > 0.7, `ribbon flat and dimmed (${info.strength}, ${info.dim})`);
  assert(info.rowInert, "the row behind is inert");
  const href = await page.evaluate(() => document.querySelector("#detail .detail-link").getAttribute("href"));
  assert(href === "demos/cobranza/index.html?sample", href);
  await until(page, () => document.activeElement?.className === "detail-close", null, 15000);
  assert(await page.evaluate(() => document.activeElement?.className === "detail-close"), "focus moved to the close button");
  await page.keyboard.press("Escape");
  await until(page, () => !window.__site.detail.isOpen() && window.__site.ribbon.strength > 0.999 && window.__site.ribbon.items.every((i) => i.focus === 0), null, 30000);
  await until(page, () => getComputedStyle(document.getElementById("detail")).visibility === "hidden", null, 30000);
  assert(!(await page.evaluate(() => document.querySelector(".row").inert)), "the row is live again");
  assert(!(await page.evaluate(() => location.hash.startsWith("#/ejemplo"))), "address back to the home");
  return "open and close";
});

await test("the browser's back button closes the sheet, forward reopens it, and a deep link opens straight onto it", async () => {
  await centreCard(page, "reporte"); await page.click('.card[data-id="reporte"]', { position: { x: 200, y: 150 } });
  await until(page, () => window.__site.detail.isOpen() && window.__site.detail.current() === "reporte", null, 30000);
  await page.goBack();
  await until(page, () => !window.__site.detail.isOpen(), null, 30000);
  await page.goForward();
  await until(page, () => window.__site.detail.isOpen() && window.__site.detail.current() === "reporte", null, 30000);
  await page.keyboard.press("Escape");
  await until(page, () => !window.__site.detail.isOpen(), null, 30000);
  const deep = await browser.newPage({ viewport: { width: 1260, height: 615 } });
  await deep.goto(`${base}?gl#/ejemplo/cuadre`);
  await until(deep, () => window.__site && window.__site.detail.isOpen() && window.__site.detail.current() === "cuadre", null, 40000);
  assert(await deep.evaluate(() => document.getElementById("detail-title").textContent === "Que el banco cuadre"), "deep link shows the right example");
  await deep.close();
  return "back, forward, deep link";
});

await test("a name in the Todos list opens its example", async () => {
  await page.click("#mode-full");
  await until(page, () => getComputedStyle(document.getElementById("full")).visibility === "visible");
  await page.click('#full a[href="#/ejemplo/cuadre"]');
  await until(page, () => window.__site.detail.isOpen() && window.__site.detail.current() === "cuadre" && window.__site.ribbon.items.find((i) => i.card.id === "cuadre").focus > 0.999, null, 40000);
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("full")).visibility === "hidden"), "the list is gone");
  assert((await page.evaluate(() => document.getElementById("detail-title").textContent)) === "Que el banco cuadre", "right example");
  await page.keyboard.press("Escape");
  await until(page, () => !window.__site.detail.isOpen() && window.__site.ribbon.strength > 0.999, null, 40000);
  return "Todos -> detail -> back";
});

await test("the contact card opens the contact sheet instead of a detail", async () => {
  await centreCard(page, "contacto"); await page.click('.card[data-id="contacto"]', { position: { x: 200, y: 150 } });
  await until(page, () => getComputedStyle(document.getElementById("sheet-contact")).visibility === "visible");
  assert(!(await page.evaluate(() => window.__site.detail.isOpen())), "no detail opened");
  await page.keyboard.press("Escape");
  await until(page, () => getComputedStyle(document.getElementById("sheet-contact")).visibility === "hidden");
  return "contact sheet";
});

await test("the profile opens a black hole in the scene (lens), the text arrives inside it, and it closes again", async () => {
  await ensureClean(page);
  assert(await page.evaluate(() => window.__site.water.lensAvailable()), "the lens pass is available");
  assert(await page.evaluate(() => document.documentElement.classList.contains("lens")), "lens mode on");
  await page.click("#btn-profile");
  await until(page, () => window.__site.water.lens.p > 0.995, null, 40000);
  await until(page, () => getComputedStyle(document.getElementById("sheet-profile")).opacity > 0.98, null, 40000);
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("sheet-profile")).backgroundColor === "rgba(0, 0, 0, 0)"), "the sheet is see-through: the hole is drawn behind it");
  assert(await page.evaluate(() => window.__site.scroller.enabled), "the row can still be scrolled");
  const before = await page.evaluate(() => window.__site.scroller.target);
  await page.mouse.move(630, 300); await page.mouse.wheel(0, 300);
  await until(page, (b) => window.__site.scroller.target > b + 100, before);
  assert(await page.evaluate((b) => window.__site.scroller.target > b + 100, before), "the wheel still moves the row behind the open hole");
  const text = await page.evaluate(() => document.querySelector("#sheet-profile .inner").textContent);
  assert(/Kevin Castillo/.test(text) && /Dime qué necesitas y lo construyo/.test(text) && /cotizaci/.test(text) && !/cuánto cuesta/i.test(text), text.slice(0, 80));
  await page.keyboard.press("Escape");
  await until(page, () => window.__site.water.lens.p < 0.005, null, 40000);
  await until(page, () => getComputedStyle(document.getElementById("sheet-profile")).visibility === "hidden", null, 40000);
  
  return "lens opened and closed";
});

await test("Profile and Contact are different: statement and steps vs. choices and buttons; the topic chips fill the message", async () => {
  await ensureClean(page);
  await page.click("#btn-profile");
  await until(page, () => getComputedStyle(document.getElementById("sheet-profile")).opacity > 0.98, null, 40000);
  const prof = await page.evaluate(() => ({ h: document.querySelector("#sheet-profile h2").textContent, steps: document.querySelectorAll("#sheet-profile .steps li").length, chips: document.querySelectorAll("#sheet-profile .chip").length }));
  assert(prof.steps === 3 && prof.chips === 0, JSON.stringify(prof));
  await page.click("#profile-to-contact");
  await until(page, () => getComputedStyle(document.getElementById("sheet-contact")).opacity > 0.98 && window.__site.water.lens.mood > 0.95, null, 40000);
  const con = await page.evaluate(() => ({ h: document.querySelector("#sheet-contact h2").textContent, chips: document.querySelectorAll("#sheet-contact .chip").length, steps: document.querySelectorAll("#sheet-contact .steps").length }));
  assert(con.chips === 6 && con.steps === 0 && con.h !== prof.h, JSON.stringify(con));
  const wa0 = await page.evaluate(() => document.getElementById("contact-wa").href);
  await page.click('#sheet-contact .chip[data-topic="Cobranza"]');
  const wa1 = await page.evaluate(() => decodeURIComponent(document.getElementById("contact-wa").href)), mail1 = await page.evaluate(() => decodeURIComponent(document.getElementById("contact-mail").href));
  assert(wa1.startsWith("https://wa.me/524431692514?text=") && /cobranza/.test(wa1) && wa1 !== wa0, wa1);
  assert(mail1.startsWith("mailto:castillok54@gmail.com") && /cobranza/.test(mail1), mail1);
  assert(await page.evaluate(() => document.querySelector("#sheet-contact .small").textContent.includes("443 169 2514")), "the number is shown");
  await page.click('#sheet-contact .chip[data-topic="Cobranza"]');   // toggles off: back to the plain message
  assert((await page.evaluate(() => decodeURIComponent(document.getElementById("contact-wa").href))) === decodeURIComponent(wa0), "back to the plain message");
  await page.keyboard.press("Escape");
  await until(page, () => window.__site.water.lens.p < 0.005, null, 40000);
  await until(page, () => ["sheet-profile", "sheet-contact"].every((id) => getComputedStyle(document.getElementById(id)).visibility === "hidden"), null, 40000);
  assert(await page.evaluate(() => ["sheet-profile", "sheet-contact"].every((id) => getComputedStyle(document.getElementById(id)).visibility === "hidden")), "no invisible sheet is left over the page (it would block the clicks)");
  return "profile vs contact";
});

await test("each sample app opens from the site with its example data", async () => {
  for (const id of ["reporte", "cobranza", "cuadre", "tablero", "aviso", "pedidos", "listas", "comisiones"]) {
    const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(String(e)));
    await p.goto(`http://127.0.0.1:4302/demos/${id}/index.html?sample`);
    await p.waitForSelector(".kit-kpi", { timeout: 30000 });
    assert(errs.length === 0, `${id}: ${errs.join("|")}`);
    await p.close();
  }
  return "8 apps open with their data";
});

await test("'Todos' lists every example, built or coming, and 'Destacados' brings the row back", async () => {
  await ensureClean(page);
  await page.click("#mode-full"); await until(page, () => getComputedStyle(document.getElementById("full")).visibility === "visible");
  const names = await page.evaluate(() => [...document.querySelectorAll("#full a, #full .soon")].map((e) => e.textContent));
  assert(names.length === 8, `${names.length} names`);
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("full")).visibility === "visible"), "list visible");
  await page.click("#mode-featured"); await until(page, () => getComputedStyle(document.getElementById("full")).visibility === "hidden");
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("full")).visibility === "hidden"), "list hidden again");
  return "8 names";
});

await test("profile and contact sheets open with a click and close with Esc; links point where they should", async () => {
  await ensureClean(page);
  await page.click("#btn-profile"); await until(page, () => getComputedStyle(document.getElementById("sheet-profile")).visibility === "visible");
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("sheet-profile")).visibility === "visible"), "profile visible");
  await page.keyboard.press("Escape"); await until(page, () => getComputedStyle(document.getElementById("sheet-profile")).visibility === "hidden");
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("sheet-profile")).visibility === "hidden"), "profile closed");
  await page.click("#btn-contact"); await until(page, () => getComputedStyle(document.getElementById("sheet-contact")).visibility === "visible");
  const hrefs = await page.evaluate(() => [document.getElementById("contact-wa").href, document.getElementById("contact-mail").href]);
  assert(hrefs[0].startsWith("https://wa.me/524431692514"), hrefs[0]);
  assert(hrefs[1].startsWith("mailto:castillok54@gmail.com"), hrefs[1]);
  assert(await page.evaluate(() => getComputedStyle(document.getElementById("sheet-contact")).visibility === "visible"), "contact visible");
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  return "both sheets";
});

await test("nothing leaves the browser: every request goes to the site itself", async () => {
  const external = requests.filter((u) => !u.startsWith("http://127.0.0.1:4302/") && !u.startsWith("blob:") && !u.startsWith("data:"));
  assert(external.length === 0, `external requests: ${external.join(", ")}`);
  return `${requests.length} requests, all local`;
});

await test("no script or console errors", async () => { assert(errors.length === 0, errors.join(" | ")); return "clean"; });
await ctx.close();

// the switch: ?water=0 leaves the water off
const ctx3 = await browser.newContext({ viewport: { width: 1260, height: 615 } });
const p3 = await ctx3.newPage();
await p3.goto(`${base}?gl&water=0`);
await p3.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 40000 });
await p3.waitForTimeout(1500);
await test("water=0 keeps the water off", async () => {
  for (let i = 0; i < 12; i++) { await p3.mouse.move(300 + i * 40, 320); await p3.waitForTimeout(30); }
  const w = await p3.evaluate(() => ({ en: window.__site.water.enabled, st: window.__site.water.stamps, ac: window.__site.water.active }));
  assert(!w.en && w.st === 0 && !w.ac, JSON.stringify(w));
  return "off";
});
await test("the lens still works with ?water=0", async () => {
  await p3.click("#btn-contact");
  await until(p3, () => window.__site.water.lens.p > 0.995, null, 40000);
  assert(await p3.evaluate(() => !window.__site.water.enabled), "water is off");
  await p3.keyboard.press("Escape");
  await until(p3, () => window.__site.water.lens.p < 0.005, null, 40000);
  return "lens without water";
});
await ctx3.close();

// the governor: each quality level, forced with ?quality=N
async function qualityPage(level, scale = 1) {
  const c = await browser.newContext({ viewport: { width: 1260, height: 615 }, deviceScaleFactor: scale });
  const pg = await c.newPage();
  await pg.goto(`${base}?quality=${level}`);
  await pg.waitForFunction(() => !document.body.classList.contains("booting"), null, { timeout: 40000 });
  await pg.waitForTimeout(1500);
  return { c, pg };
}
await test("quality 1 draws at a lower pixel ratio (even on a 2x screen)", async () => {
  const { c, pg } = await qualityPage(1, 2);
  const dpr = await pg.evaluate(() => window.__site.stage.state.dpr);
  assert(dpr <= 1.25, `dpr ${dpr}`);
  await c.close();
  return `dpr ${dpr}`;
});
await test("quality 2 gives up the ripples but the lens still works", async () => {
  const { c, pg } = await qualityPage(2);
  for (let i = 0; i < 12; i++) { await pg.mouse.move(300 + i * 40, 320); await pg.waitForTimeout(30); }
  const w = await pg.evaluate(() => ({ en: window.__site.water.enabled, st: window.__site.water.stamps }));
  assert(!w.en && w.st === 0, JSON.stringify(w));
  await pg.click("#btn-profile");
  await until(pg, () => window.__site.water.lens.p > 0.995, null, 40000);
  await c.close();
  return "no ripples, lens fine";
});
await test("quality 3 is the plain list: no canvas, cards open the working example in a new tab, the contact card opens the contact sheet", async () => {
  const { c, pg } = await qualityPage(3);
  assert(await pg.evaluate(() => document.documentElement.classList.contains("plain") && getComputedStyle(document.getElementById("gl")).display === "none"), "plain mode");
  const link = await pg.evaluate(() => { const a = document.querySelector('.card[data-id="cobranza"]'); return [a.getAttribute("href"), a.target]; });
  assert(link[0] === "demos/cobranza/index.html?sample" && link[1] === "_blank", link.join());
  assert(await pg.evaluate(() => document.documentElement.scrollHeight > innerHeight + 100), "the page is taller than the screen and can scroll");
  await pg.click('.card[data-id="contacto"]');
  await until(pg, () => getComputedStyle(document.getElementById("sheet-contact")).visibility === "visible");
  assert(await pg.evaluate(() => getComputedStyle(document.getElementById("sheet-contact")).visibility === "visible"), "contact sheet opens in plain mode");
  await c.close();
  return "plain list";
});
await test("when nothing moves the page saves effort (every other frame), and wakes up on the pointer", async () => {
  const { c, pg } = await qualityPage(0);
  await pg.waitForTimeout(6500);
  assert(!(await pg.evaluate(() => window.__site.busy())), "idle after a few quiet seconds");
  await pg.mouse.move(600, 300); await pg.mouse.move(640, 320);
  assert(await pg.evaluate(() => window.__site.busy()), "busy again the moment the pointer moves");
  await c.close();
  return "idle and awake";
});

// the built dist, served like the real host would: every file loads, unknown addresses get the friendly 404
{
  const { spawn, execFileSync } = await import("node:child_process");
  execFileSync("node", ["tools/build-dist.mjs", "--out", "tmp/dist-serve"], { stdio: "ignore" });
  const srv = spawn("node", ["tools/serve.mjs", "4309"], { env: { ...process.env, SITE_ROOT: "tmp/dist-serve" }, stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 1500));
  const c = await browser.newContext({ viewport: { width: 1260, height: 615 } });
  const pg = await c.newPage();
  const bad = [];
  pg.on("response", (r) => { if (r.status() >= 400 && !/\/nope-/.test(r.url())) bad.push(`${r.status()} ${r.url()}`); });
  await pg.goto("http://127.0.0.1:4309/index.html?gl");
  await test("the built dist boots and loads every file", async () => {
    await pg.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 60000 });
    assert(bad.length === 0, bad.join(" | "));
    assert((await pg.evaluate(() => document.title)).startsWith("Cuadra"), "title");
    return "dist boots, no failed requests";
  });
  await test("an unknown address shows the friendly 404 page with a 404 status", async () => {
    const r = await pg.goto("http://127.0.0.1:4309/nope-esto-no-existe");
    assert(r.status() === 404, `status ${r.status()}`);
    assert((await pg.textContent("h1")).includes("No encontramos esa página"), "friendly page");
    return "404 page";
  });
  await c.close(); srv.kill();
}

// a video that cannot be loaded shows its still frame instead of an empty card
{
  const c = await browser.newContext({ viewport: { width: 1260, height: 615 } });
  const pg = await c.newPage();
  await pg.route(/\/media\/[a-z]+\.(mp4|webm)(\?.*)?$/, (route) => route.abort());
  await pg.goto(`${base}?gl`);
  await pg.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 60000 });
  await test("videos that cannot load fall back to their still frame", async () => {
    await until(pg, () => window.__site.ribbon.items.filter((i) => i.card.kind === "video").every((i) => i.mat.uniforms.uVideo.value && !i.mat.uniforms.uVideo.value.isVideoTexture), null, 30000);
    const ok = await pg.evaluate(() => window.__site.ribbon.items.filter((i) => i.card.kind === "video").every((i) => i.mat.uniforms.uVideo.value && !i.mat.uniforms.uVideo.value.isVideoTexture));
    assert(ok, "every video card uses its still frame");
    return "still frames shown";
  });
  await c.close();
}

// a phone: swiping along either axis moves the row (touch events sent through the browser's own input channel)
{
  const c = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await c.newPage();
  await pg.goto(`${base}?gl`);
  await pg.waitForFunction(() => window.__site && !document.body.classList.contains("booting"), null, { timeout: 40000 });
  await pg.waitForTimeout(2500);
  const cdp = await c.newCDPSession(pg);
  const swipe = async (x0, y0, x1, y1) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 10; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / 10, y: y0 + ((y1 - y0) * i) / 10 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await test("phone: a horizontal swipe moves the row, and so does a vertical one", async () => {
    const a = await pg.evaluate(() => window.__site.scroller.target);
    await swipe(300, 400, 100, 400);
    await until(pg, (v) => window.__site.scroller.target > v + 100, a, 30000);
    const b = await pg.evaluate(() => window.__site.scroller.target);
    assert(b > a + 100, `horizontal swipe moved ${a} -> ${b}`);
    await swipe(200, 600, 200, 300);
    await until(pg, (v) => window.__site.scroller.target > v + 100, b, 30000);
    const d = await pg.evaluate(() => window.__site.scroller.target);
    assert(d > b + 100, `vertical swipe moved ${b} -> ${d}`);
    return `${Math.round(a)} -> ${Math.round(b)} -> ${Math.round(d)}`;
  });
  await test("phone: the corners stay clear of the cards and the detail sheet is one scrolling column", async () => {
    const m = await pg.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { tl: r(".nav.tl").bottom, tr: r(".nav.tr").bottom, bl: r(".nav.bl").top, br: r(".nav.br").top, card: r(".card").top }; });
    assert(m.tl < m.card && m.bl > m.card, JSON.stringify(m));
    await centreCard(pg, "cobranza");
    await pg.tap('.card[data-id="cobranza"]');
    await until(pg, () => window.__site.detail.isOpen() && window.__site.ribbon.items.find((i) => i.card.id === "cobranza").focus > 0.999, null, 40000);
    const col = await pg.evaluate(() => getComputedStyle(document.querySelector(".detail-scroll")).gridTemplateColumns.split(" ").length);
    assert(col === 1, `${col} columns`);
    await pg.keyboard.press("Escape");
    await until(pg, () => !window.__site.detail.isOpen(), null, 40000);
    return "corners clear, one column";
  });
  await c.close();
}

// the plain fallback (no WebGL): real videos in a vertical list, nothing breaks
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 780 } });
const p2 = await ctx2.newPage(); const errs2 = [];
p2.on("pageerror", (e) => errs2.push(String(e)));
await p2.goto(`${base}?plain`);
await p2.waitForFunction(() => !document.body.classList.contains("booting"), null, { timeout: 20000 });
await p2.waitForTimeout(1200);
await test("plain mode: no canvas shown, the cards are a list with visible videos", async () => {
  assert(await p2.evaluate(() => getComputedStyle(document.getElementById("gl")).display === "none"), "canvas hidden");
  const boxes = await p2.evaluate(() => [...document.querySelectorAll(".card .media video")].map((v) => v.getBoundingClientRect().height));
  assert(boxes.length === 9 && boxes.every((h) => h > 100), `video heights ${boxes}`);
  assert(errs2.length === 0, errs2.join("|"));
  return "3 visible videos";
});
await ctx2.close(); await browser.close(); server.close();

let failed = 0;
for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.d})`); if (!r.ok) failed++; }
console.log(`\n${results.length - failed}/${results.length} browser checks passed`);
process.exit(failed ? 1 : 0);
