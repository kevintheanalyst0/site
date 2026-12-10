// Boot: data, DOM, WebGL stage, ribbon, scroll, intro. Falls back to a plain list when WebGL is missing, motion is
// reduced, or the machine cannot keep up (js/governor.js).
import { buildUI, wireSheets } from "./ui.js";
import { createStage } from "./stage.js";
import { createRibbon } from "./ribbon.js";
import { createScroller } from "./input.js";
import { createWater } from "./water.js";
import { createDetail } from "./detail.js";
import { createGovernor } from "./governor.js";

const root = document.documentElement;
const gsap = window.gsap;
const params = new URLSearchParams(location.search);
const data = await (await fetch("data/samples.json")).json();
const ui = buildUI(data);
const sheets = wireSheets(ui, gsap);

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let stage = null;
if (!params.has("plain") && (!reduced || params.has("gl"))) {
  try { stage = createStage(document.getElementById("gl")); } catch { stage = null; }
}
const loader = document.getElementById("loader");

function finishBoot() {
  document.body.classList.remove("booting");
  gsap.to(loader, { opacity: 0, duration: 0.6, ease: "power2.out", onComplete: () => loader?.remove() });
}

// the "Todos" list and the toggle work in both modes
const state = { mode: null };
function setMode(full) {
  document.body.classList.toggle("full", full);
  ui.buttons.modeFeatured.setAttribute("aria-pressed", String(!full));
  ui.buttons.modeFull.setAttribute("aria-pressed", String(full));
  ui.full.setAttribute("aria-hidden", String(!full));
  ui.row.style.pointerEvents = full ? "none" : "";
  gsap.to(ui.full, { autoAlpha: full ? 1 : 0, duration: 0.5, ease: "power2.out" });
  if (state.mode) state.mode(full);
}
ui.buttons.modeFeatured.addEventListener("click", () => setMode(false));
ui.buttons.modeFull.addEventListener("click", () => setMode(true));

/** The plain version: the same cards as a list with the real videos. A card opens its working example in a new tab. */
function plainCards() {
  data.cards.forEach((card, i) => {
    const a = ui.cardEls[i];
    a.style.transform = "";
    if (card.detail) { a.href = card.detail.demo; a.target = "_blank"; a.rel = "noopener"; }
    else if (card.kind === "cta") a.addEventListener("click", (e) => { e.preventDefault(); ui.buttons.contactBtn.click(); });
  });
  ui.full.querySelectorAll("a").forEach((a) => {
    const card = data.cards.find((c) => a.getAttribute("href").endsWith(`/${c.id}`));
    if (card?.detail) { a.href = card.detail.demo; a.target = "_blank"; a.rel = "noopener"; }
  });
  document.querySelectorAll("video").forEach((v) => v.play().catch(() => {}));
}

if (!stage) {
  root.classList.add("plain");
  plainCards();
  finishBoot();
} else {
  root.classList.add("gl");
  let running = true;
  const water = createWater(stage, { enabled: params.get("water") !== "0" });
  sheets.useLens(water);
  const ribbon = createRibbon(stage, data.cards, ui.cardEls);
  const N = ui.cardEls.length;
  let cardW = 0;                                    // read on resize only: asking the layout every frame is a stall
  const pitch = () => (cardW || (cardW = ui.cardEls[0].offsetWidth)) + stage.state.W * 0.01;   // card width + the gap
  const total = () => N * pitch();
  stage.onResize(() => { cardW = 0; ribbon.measure(); ribbon.redrawOverlays(); });
  const scroller = createScroller(pitch);
  const intro = { x: stage.state.W * 0.7, fade: 0, ui: 0 };
  state.mode = (full) => { gsap.to(ribbon, { alpha: full ? 0 : 1, duration: 0.6, ease: "power2.out" }); scroller.enabled = !full; };

  // the detail sheet and its address (#/ejemplo/<id>): cards open it, Esc / the X / the browser's back button close it
  const detail = createDetail({ stage, ribbon, water, ui, data, scroller, gsap });
  detail.requestClose = () => { if (history.state?.detail) history.back(); else { history.replaceState(null, "", "#/"); detail.close(); } };
  const fromHash = () => /^#\/ejemplo\/([\w-]+)/.exec(location.hash)?.[1] || null;
  ui.cardEls.forEach((el, i) => el.addEventListener("click", (e) => {
    if (!running) return;                     // plain list: the link does what a link does
    e.preventDefault();
    const card = data.cards[i];
    if (card.kind === "cta") { ui.buttons.contactBtn.click(); return; }
    if (detail.isOpen() || !card.detail) return;
    history.pushState({ detail: card.id }, "", `#/ejemplo/${card.id}`);
    detail.open(card.id, el);
  }));
  // a name in the "Todos" list: go back to the row, bring that card to the middle, then open it
  ui.full.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => {
    if (!running) return;
    e.preventDefault();
    const id = a.getAttribute("href").split("/").pop(), i = data.cards.findIndex((c) => c.id === id), card = data.cards[i];
    if (i < 0 || !card.detail) return;
    setMode(false);
    const p = pitch(), T = N * p;
    scroller.target = i * p + Math.round((scroller.current - i * p) / T) * T;
    setTimeout(() => { if (running) { history.pushState({ detail: id }, "", `#/ejemplo/${id}`); detail.open(id, ui.cardEls[i]); } }, 900);
  }));
  window.addEventListener("popstate", () => { if (!running) return; const id = fromHash(); if (id) detail.open(id); else detail.close(); });

  /** Last resort when the machine cannot keep up: drop WebGL, show the plain list. */
  function goPlain() {
    running = false;
    if (detail.isOpen()) detail.close();
    water.lens.p = 0;
    sheets.useLens({ lensAvailable: () => false, lens: { p: 0, mood: 0 } });
    root.classList.remove("gl", "lens"); root.classList.add("plain");
    ui.row.inert = false; document.querySelectorAll(".nav").forEach((n) => { n.inert = false; });
    plainCards();
  }
  const governor = createGovernor({ stage, water, goPlain, params });

  // wait for the pictures, but never forever. A picture that fails to load is replaced by its still frame.
  const videos = [...document.querySelectorAll("video")];
  const ready = Promise.race([
    Promise.all(videos.map((v) => (v.readyState >= 3 ? 1 : new Promise((r) => { v.addEventListener("canplay", r, { once: true }); v.addEventListener("error", r, { once: true, capture: true }); })))),
    new Promise((r) => setTimeout(r, 7000)),
  ]);
  const fonts = document.fonts?.ready ?? Promise.resolve();
  Promise.all([ready, fonts, new Promise((r) => setTimeout(r, 900))]).then(() => {
    videos.forEach((v) => v.play().catch(() => {}));
    ribbon.measure(); ribbon.redrawOverlays();
    water.warm();
    finishBoot();
    const deep = fromHash();
    if (deep) { intro.x = 0; intro.fade = 1; setTimeout(() => detail.openNow(deep), 60); }
    else gsap.to(intro, { x: 0, duration: 1.9, ease: "power4.out", delay: 0.15 });
    if (!deep) gsap.to(intro, { fade: 1, duration: 1.8, ease: "power2.inOut" });
  });

  // when nothing is moving, draw every other frame: the videos run at 30 fps anyway, and the battery thanks us
  let lastActivity = performance.now(), skip = false;
  for (const ev of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"]) window.addEventListener(ev, () => { lastActivity = performance.now(); }, { passive: true });
  const busy = () => detail.busy() || sheets.isOpen() || water.active || water.lens.p > 0.001 || intro.fade < 0.999 || intro.x > 0.5
    || Math.abs(scroller.target - scroller.current) > 0.5 || Math.abs(scroller.velocity) > 0.005 || performance.now() - lastActivity < 2500;

  const smoothstep01 = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  let prev = performance.now();
  const frame = (now) => {
    if (!running) return;
    if (!busy()) { skip = !skip; if (skip) { requestAnimationFrame(frame); return; } }
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    governor.update(dt, now / 1000);
    scroller.step(dt);
    // the row loops: every card sits at its place around the centre, wrapped into one full turn
    const p = pitch(), T = N * p;
    ui.cardEls.forEach((el, i) => {
      let o = i * p - scroller.current + intro.x;
      o = ((((o + T / 2) % T) + T) % T) - T / 2;
      el.style.transform = `translate3d(${o}px,0,0)`; ribbon.items[i].dx = o;
      { const t = o / (T / 2); ribbon.items[i].fade = t > 0.55 ? 1 - smoothstep01((t - 0.55) / 0.4) : 1; }   // a card that wraps round from the far right fades in the distance instead of popping
    });
    ribbon.update(scroller.velocity, now / 1000);
    stage.floorMat.uniforms.uFade.value = intro.fade * (document.body.classList.contains("full") ? 0.4 : 1) * detail.floor();
        detail.update();
    water.update(dt, now / 1000);
    water.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // lets tests and the dev console look inside
  window.__site = { stage, ribbon, scroller, pitch, total, intro, water, detail, governor, busy };
  document.addEventListener("visibilitychange", () => videos.forEach((v) => (document.hidden ? v.pause() : v.play().catch(() => {}))));
}
