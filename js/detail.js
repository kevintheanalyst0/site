// Opening and closing an example: the card flattens and grows into a white sheet, the others dim, the sheet fills with
// its text and pictures, and the water keeps running over all of it. The sheet's background is the card's own plane;
// its pictures and videos are WebGL planes laid over DOM placeholders so the water bends them too.
import { mediaVertex, mediaFragment } from "./shaders.js";

export function createDetail({ stage, ribbon, water, ui, data, scroller, gsap }) {
  const ver = data.mediaVersion ? `?v=${data.mediaVersion}` : "";   // see ui.js: pictures change under the same name
  const { THREE } = stage;
  const el = ui.detail, scrollEl = el.querySelector(".detail-scroll"), mediaBox = el.querySelector(".detail-media");
  const titleEl = el.querySelector(".detail-title"), textEl = el.querySelector(".detail-text"), rowEl = el.querySelector(".detail-row"), linkEl = el.querySelector(".detail-link");
  const closeBtn = el.querySelector(".detail-close");
  const state = { id: null, planes: [], tl: null, mediaAlpha: 0, item: null, opener: null };
  const loader = new THREE.TextureLoader();

  function makePlane(spec, holder) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: mediaVertex, fragmentShader: mediaFragment, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uTex: { value: null }, uHasTex: { value: 0 }, uTexAspect: { value: 1.6 }, uSize: { value: new THREE.Vector2(10, 10) }, uRadius: { value: 14 }, uClip: { value: new THREE.Vector4(-1e5, -1e5, 1e5, 1e5) }, uAlpha: { value: 0 } },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.renderOrder = 10; mesh.frustumCulled = false;
    stage.scene.add(mesh);
    const plane = { mesh, mat, holder, video: null, tex: null };
    if (spec.kind === "video") {
      const v = document.createElement("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.setAttribute("aria-hidden", "true");
      v.style.cssText = "position:fixed;left:-9999px;width:2px;height:2px;opacity:0";
      for (const [ext, type] of [["mp4", "video/mp4"], ["webm", "video/webm"]]) { const s = document.createElement("source"); s.src = `${spec.src}.${ext}${ver}`; s.type = type; v.append(s); }
      document.body.append(v);
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      plane.video = v; plane.tex = tex; mat.uniforms.uTex.value = tex; mat.uniforms.uHasTex.value = 1;
      v.addEventListener("loadedmetadata", () => { mat.uniforms.uTexAspect.value = v.videoWidth / v.videoHeight; });
      v.play().catch(() => {});
    } else {
      loader.load(`${spec.src}${ver}`, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; plane.tex = tex; mat.uniforms.uTex.value = tex; mat.uniforms.uHasTex.value = 1;
        mat.uniforms.uTexAspect.value = tex.image.width / tex.image.height;
      });
    }
    return plane;
  }

  function clearPlanes() {
    for (const p of state.planes) { stage.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mat.dispose(); p.tex?.dispose(); if (p.video) { p.video.pause(); p.video.remove(); } }
    state.planes = []; mediaBox.replaceChildren();
  }

  function fill(card) {
    const d = card.detail;
    titleEl.textContent = card.title; textEl.textContent = d.text;
    rowEl.replaceChildren();
    const arrow = document.createElement("a"); arrow.className = "detail-arrow"; arrow.href = d.demo; arrow.target = "_blank"; arrow.rel = "noopener"; arrow.setAttribute("aria-label", `${d.demoLabel}: ${card.title}`);
    arrow.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 16L16 8M9.5 8H16v6.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
    rowEl.append(arrow);
    for (const t of d.tags) { const s = document.createElement("span"); s.className = "pill"; s.textContent = t; rowEl.append(s); }
    linkEl.href = d.demo; linkEl.textContent = d.demoLabel;
    clearPlanes();
    d.media.forEach((m) => {
      const holder = document.createElement("div"); holder.className = "m"; holder.style.setProperty("--ar", m.kind === "video" ? "16 / 9" : "1.28");
      if (m.alt) { holder.setAttribute("role", "img"); holder.setAttribute("aria-label", m.alt); }
      mediaBox.append(holder);
      state.planes.push(makePlane(m, holder));
    });
    scrollEl.scrollTop = 0;
  }

  const setInert = (on) => {
    for (const n of [ui.row, ...document.querySelectorAll(".nav")]) n.inert = on;
    document.body.classList.toggle("detail-open", on);
  };

  function open(id, opener) {
    const card = data.cards.find((c) => c.id === id && c.detail);
    if (!card || state.id === id) return;
    if (state.id) { instantClose(); }
    const item = ribbon.items.find((it) => it.card.id === id);
    state.id = id; state.item = item; state.opener = opener || item.el;
    fill(card);
    el.setAttribute("aria-hidden", "false"); el.classList.add("open");
    scroller.enabled = false; setInert(true);
    const { W, H } = stage.state;
    ribbon.sheetRadius = 28;
    const sheetRect = () => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right }; };
    ribbon.sheetRect = sheetRect();
    state.tl?.kill();
    const fade = { floor: 1 }; state.fade = fade;
    gsap.set(el, { visibility: "visible" });
    const r0 = item.el.getBoundingClientRect();
    water.splash((r0.left + r0.width / 2) / W, 1 - (r0.top + r0.height / 2) / H, 0.55);
    state.tl = gsap.timeline({ defaults: { ease: "power3.inOut" } })
      .to(ribbon, { strength: 0, duration: 1.0 }, 0)
      .to(ribbon, { dim: 0.82, duration: 0.9 }, 0)
      .to(item, { focus: 1, duration: 1.1 }, 0)
      .to(fade, { floor: 0.15, duration: 0.9 }, 0)
      .to(el, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0.78)
      .to(state, { mediaAlpha: 1, duration: 0.6, ease: "power2.out" }, 0.85)
      .add(() => closeBtn.focus({ preventScroll: true }), 1.0);
  }

  function close() {
    if (!state.id) return;
    const item = state.item, opener = state.opener;
    state.tl?.kill();
    const fade = state.fade || { floor: 0.15 };
    state.tl = gsap.timeline({ defaults: { ease: "power3.inOut" } })
      .to(state, { mediaAlpha: 0, duration: 0.25, ease: "power2.in" }, 0)
      .to(el, { opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(item, { focus: 0, duration: 1.0 }, 0.15)
      .to(ribbon, { strength: 1, duration: 1.0 }, 0.15)
      .to(ribbon, { dim: 0, duration: 0.9 }, 0.2)
      .to(fade, { floor: 1, duration: 0.9 }, 0.2)
      .add(() => { finishClose(); opener?.focus?.({ preventScroll: true }); }, 1.16);
    state.id = null; el.setAttribute("aria-hidden", "true"); el.classList.remove("open");
    water.splash(0.5, 0.5, 0.35);
  }
  function finishClose() { gsap.set(el, { visibility: "hidden" }); setInert(false); scroller.enabled = !document.body.classList.contains("full"); clearPlanes(); state.mediaAlpha = 0; }
  function instantClose() { state.tl?.kill(); if (state.item) state.item.focus = 0; ribbon.strength = 1; ribbon.dim = 0; gsap.set(el, { opacity: 0, visibility: "hidden" }); el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); setInert(false); scroller.enabled = true; clearPlanes(); state.mediaAlpha = 0; state.id = null; }
  /** Skip the animation (deep link or reduced motion): straight to the open state. */
  function openNow(id) { open(id); state.tl.progress(1); }

  closeBtn.addEventListener("click", () => api.requestClose());
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.id) api.requestClose(); });

  // every frame: lay each picture over its placeholder, clipped to the sheet
  function update() {
    if (!state.planes.length) return;
    const { W, H } = stage.state;
    if (state.id) ribbon.sheetRect = (() => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right }; })();
    const s = el.getBoundingClientRect();
    const clip = [s.left - W / 2, H / 2 - s.bottom, s.right - W / 2, H / 2 - s.top];
    for (const p of state.planes) {
      const r = p.holder.getBoundingClientRect();
      p.mesh.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 1);
      p.mesh.scale.set(r.width, r.height, 1);
      const u = p.mat.uniforms;
      u.uSize.value.set(r.width, r.height); u.uClip.value.set(clip[0], clip[1], clip[2], clip[3]); u.uAlpha.value = state.mediaAlpha;
      p.mesh.visible = state.mediaAlpha > 0.001 && r.bottom > s.top && r.top < s.bottom;
    }
  }

  const api = { open, close, openNow, update, busy: () => !!(state.tl && state.tl.isActive()), planesCount: () => state.planes.length, isOpen: () => !!state.id, current: () => state.id, floor: () => state.fade?.floor ?? 1, requestClose: () => {} };
  return api;
}
