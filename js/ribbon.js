// The ribbon of cards. The DOM row (js/ui.js builds it) owns layout, hit areas and accessibility; each card is also a
// WebGL plane placed on its element's rectangle every frame and bent by the vertex shader (js/shaders.js).
import { cardVertex, cardFragment } from "./shaders.js";

// the shape of the bend, in px / radians (tuned against the reference by eye)
export const SHAPE = { bowl: 0.15, swing: 1.12, diag: 0, wring: 0, kneeAt: -0.12, knee: 0.05, knee2At: 0.5, knee2: 0.09 };

function drawOverlay(canvas, card, w, h, dpr) {
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const pad = Math.max(16, Math.min(24, w * 0.04));
  const textCard = card.kind === "cta" && !card.video;   // the contact card is a picture now; its text lives in the poster
  if (textCard) {
    g.fillStyle = "#ece6da"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#111";
    const size = Math.max(26, Math.min(64, w * 0.105));
    g.font = `500 ${size}px "Hanken Grotesk", system-ui, sans-serif`;
    g.textBaseline = "top";
    const words = card.line.split(" "); let line = "", y = pad * 1.4; const lines = [];
    for (const word of words) { const t = line ? `${line} ${word}` : word; if (g.measureText(t).width > w - pad * 2 && line) { lines.push(line); line = word; } else line = t; }
    lines.push(line);
    for (const l of lines) { g.fillText(l, pad, y); y += size * 1.04; }
    g.font = `400 ${Math.max(13, size * 0.27)}px "Hanken Grotesk", system-ui, sans-serif`;
    g.fillStyle = "#444";
    g.fillText("Cuéntamelo y lo platicamos.", pad, y + size * 0.35);
  }
  // title bottom-left, arrow button bottom-right (like a label pinned on the card)
  const fs = Math.max(15, Math.min(24, w * 0.036));
  g.font = `500 ${fs}px "Hanken Grotesk", system-ui, sans-serif`;
  g.textBaseline = "alphabetic";
  g.fillStyle = textCard ? "#111" : "#fff";
  if (!textCard) { g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 8; }
  g.fillText(card.title, pad, h - pad);
  g.shadowBlur = 0;
  const r = Math.max(15, Math.min(21, w * 0.03)), cx = w - pad - r, cy = h - pad - r + 2;
  g.fillStyle = "#000"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 2; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(cx - r * 0.34, cy); g.lineTo(cx + r * 0.34, cy); g.moveTo(cx + r * 0.1, cy - r * 0.26); g.lineTo(cx + r * 0.36, cy); g.lineTo(cx + r * 0.1, cy + r * 0.26); g.stroke();
}

export function createRibbon(stage, cards, els) {
  const { THREE } = stage;
  const items = cards.map((card, i) => {
    const el = els[i];
    const overlay = document.createElement("canvas");
    const overlayTex = new THREE.CanvasTexture(overlay);
    overlayTex.colorSpace = THREE.SRGBColorSpace;
    let videoTex = null, video = null;
    if (card.video) {
      video = document.getElementById(`video-${card.id}`);
      videoTex = new THREE.VideoTexture(video);
      videoTex.colorSpace = THREE.SRGBColorSpace;
      videoTex.minFilter = THREE.LinearFilter; videoTex.generateMipmaps = false;
    }
    const mat = new THREE.ShaderMaterial({
      vertexShader: cardVertex, fragmentShader: cardFragment, transparent: true, depthWrite: false,
      uniforms: {
        uHalfW: { value: 640 }, uP: { value: 1 }, uV: { value: 0 }, uBowl: { value: SHAPE.bowl }, uSwing: { value: SHAPE.swing },
        uDiag: { value: SHAPE.diag }, uWring: { value: SHAPE.wring }, uHover: { value: 0 }, uKnee2At: { value: SHAPE.knee2At }, uKnee2: { value: SHAPE.knee2 }, uKneeAt: { value: SHAPE.kneeAt }, uKnee: { value: SHAPE.knee },
        uVideo: { value: videoTex }, uOverlay: { value: overlayTex }, uHasVideo: { value: videoTex ? 1 : 0 }, uVideoAspect: { value: 16 / 9 }, uWhite: { value: 0 }, uOverlayA: { value: 1 },
        uSize: { value: new THREE.Vector2(100, 100) }, uRadius: { value: 22 }, uDim: { value: 0 }, uAlpha: { value: 1 }, uTime: { value: 0 },
      },
    });
    if (video) {
      // if neither source can be played, show the still frame instead of an empty card
      video.addEventListener("error", () => setTimeout(() => {
        if (video.networkState !== 3 && !video.error) return;
        new THREE.TextureLoader().load(video.getAttribute("poster"), (t) => {
          t.colorSpace = THREE.SRGBColorSpace; mat.uniforms.uVideo.value = t; mat.uniforms.uHasVideo.value = 1; mat.uniforms.uVideoAspect.value = t.image.width / t.image.height;
        });
      }, 300), true);
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 72, 28), mat);
    mesh.frustumCulled = false;
    stage.scene.add(mesh);
    return { card, el, mesh, mat, overlay, overlayTex, video, hover: 0, hoverTarget: 0, drawn: "", focus: 0, lay: null, dx: 0, fade: 1 };
  });

  items.forEach((it) => {
    it.el.addEventListener("pointerenter", () => { it.hoverTarget = 1; });
    it.el.addEventListener("pointerleave", () => { it.hoverTarget = 0; });
    it.el.addEventListener("focus", () => { it.hoverTarget = 1; });
    it.el.addEventListener("blur", () => { it.hoverTarget = 0; });
  });

  const api = {
    items, strength: 1, alpha: 1, dim: 0, sheetRect: null, sheetRadius: 28,
    /** Called every frame with the scroll velocity (-1..1). */
    /** Reads where every card sits in the layout, without its slide transform. Only on resize: reading rects every frame forces a layout pass. */
    measure() {
      for (const it of items) {
        const t = it.el.style.transform; it.el.style.transform = "";
        const b = it.el.getBoundingClientRect(); it.lay = { left: b.left, top: b.top, width: b.width, height: b.height };
        it.el.style.transform = t;
      }
    },
    update(velocity, time) {
      const { W, H, dpr } = stage.state;
      if (items.some((it) => !it.lay)) api.measure();
      const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      for (const it of items) {
        const L = it.lay, base = { left: L.left + it.dx, top: L.top, width: L.width, height: L.height, right: L.left + it.dx + L.width };
        let r = base, radius = Math.max(14, base.width * 0.032);
        if (it.focus > 0 && api.sheetRect) {          // this card is opening into the sheet: grow from its place to the sheet
          const k = ease(it.focus), s = api.sheetRect;
          r = { left: base.left + (s.left - base.left) * k, top: base.top + (s.top - base.top) * k, width: base.width + (s.width - base.width) * k, height: base.height + (s.height - base.height) * k };
          r.right = r.left + r.width;
          radius += (api.sheetRadius - radius) * k;
        }
        const m = it.mesh;
        m.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0);
        m.scale.set(r.width, r.height, 1);
        m.renderOrder = it.focus > 0 ? 2 : 0;
        const u = it.mat.uniforms;
        u.uHalfW.value = W / 2; u.uP.value = api.strength; u.uV.value = velocity;
        u.uSize.value.set(r.width, r.height);
        u.uRadius.value = radius;
        u.uAlpha.value = api.alpha * it.fade; u.uTime.value = time;
        u.uDim.value = it.focus > 0 ? 0 : api.dim;
        u.uWhite.value = Math.min(1, Math.max(0, (it.focus - 0.5) / 0.45)); u.uWhite.value = u.uWhite.value * u.uWhite.value * (3 - 2 * u.uWhite.value);
        u.uOverlayA.value = 1 - Math.min(1, it.focus / 0.35);
        it.hover += (it.hoverTarget - it.hover) * 0.12; u.uHover.value = it.hover * (1 - it.focus);
        const key = `${Math.round(base.width)}x${Math.round(base.height)}@${dpr}`;
        if (key !== it.drawn) { it.drawn = key; drawOverlay(it.overlay, it.card, base.width, base.height, dpr); it.overlayTex.needsUpdate = true; }
        if (it.video && it.video.videoWidth) u.uVideoAspect.value = it.video.videoWidth / it.video.videoHeight;
        it.mesh.visible = r.right > -200 && r.left < W + 200 && api.alpha > 0.001;
      }
    },
    redrawOverlays() { items.forEach((it) => { it.drawn = ""; }); },
  };
  return api;
}
