// The water: the whole scene is rendered to a texture, a small wave simulation follows the pointer, and a last pass
// bends and lights the picture by the slope of the waves (refraction, a glint, a trace of colour fringing).
// Written for this project. It switches itself off when the pointer has been still for a while, and when the
// machine cannot keep up.
import { waterSimFragment, waterPassFragment, quadVertex } from "./shaders.js";

// All the dials of the water in one place (lower = calmer).
export const WATER = {
  simWidth: 128,     // simulation resolution: low on purpose, the surface is broad and soft like a cloth
  radius: 0.15,      // size of the fingertip, as a share of the screen height
  push: 0.055,       // how deep the finger presses the cloth (a click presses deeper)
  maxStroke: 60,     // longest stroke painted in one frame, px
  speed: 0,          // (unused: there are no travelling waves any more)
  viscosity: 0.2,    // how much the dent spreads into the cloth (stable below 0.25)
  keep: 0.965,       // share of the dent kept per step: lower = the taut cloth springs back sooner
  bend: 0.05,        // how far the picture is pulled along by the slope (a taut cloth barely stretches it)
  glint: 0.05,       // the soft sheen of the fabric on the slopes
  fringe: 0.0,       // no colour fringing: it is cloth, not glass
};
const SIM_W = WATER.simWidth;

export function createWater(stage, { enabled = true } = {}) {
  const { THREE, renderer } = stage;
  const api = { enabled, active: false, lastActive: -1e9, stamps: 0, slow: false, strength: 1, peak: () => 0, lens: { p: 0, mood: 0 } };
  // the pipeline (scene to a texture, then one final pass) is also what the black-hole lens needs, so it exists even
  // when the ripples are switched off; `enabled` only decides whether the pointer makes waves

  let sceneRT, simA, simB, simScene, finalScene, quadCam, simMat, passMat, supported = true;
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = () => new THREE.Mesh(new THREE.PlaneGeometry(2, 2));

  simMat = new THREE.ShaderMaterial({
    vertexShader: quadVertex, fragmentShader: waterSimFragment, depthTest: false, depthWrite: false,
    uniforms: { uPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uPos: { value: new THREE.Vector2(-5, -5) }, uPos2: { value: new THREE.Vector2(-5, -5) }, uAmp: { value: 0 }, uRad: { value: WATER.radius }, uAspect: { value: 1 }, uDamp: { value: WATER.keep }, uK: { value: WATER.speed }, uVisc: { value: WATER.viscosity }, uDir: { value: new THREE.Vector2(1, 0) } },
  });
  simScene = new THREE.Scene(); const sq = quad(); sq.material = simMat; simScene.add(sq);

  passMat = new THREE.ShaderMaterial({
    vertexShader: quadVertex, fragmentShader: waterPassFragment, depthTest: false, depthWrite: false,
    uniforms: { uScene: { value: null }, uHeight: { value: null }, uTexel: { value: new THREE.Vector2() }, uStrength: { value: WATER.bend }, uSpec: { value: WATER.glint }, uAberr: { value: WATER.fringe }, uShade: { value: 1.0 }, uLensP: { value: 0 }, uLensC: { value: new THREE.Vector2(0.5, 0.5) }, uLensR: { value: 0.4 }, uAspect: { value: 1 }, uTime: { value: 0 }, uMood: { value: 0 } },
  });
  finalScene = new THREE.Scene(); const fq = quad(); fq.material = passMat; finalScene.add(fq);

  function makeTargets() {
    const { W, H, dpr } = stage.state;
    let pw = W * dpr, ph = H * dpr;
    const k = Math.min(1, Math.sqrt(2.8e6 / (pw * ph)));            // never render the scene to more than ~2.8 Mpx
    pw = Math.round(pw * k); ph = Math.round(ph * k);
    sceneRT?.dispose(); simA?.dispose(); simB?.dispose();
    sceneRT = new THREE.WebGLRenderTarget(pw, ph, { samples: 4, depthBuffer: true, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const sw = SIM_W, sh = Math.max(64, Math.round(SIM_W * H / W));
    const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
    simA = new THREE.WebGLRenderTarget(sw, sh, opts); simB = new THREE.WebGLRenderTarget(sw, sh, opts);
    simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh); passMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
    simMat.uniforms.uAspect.value = W / H; passMat.uniforms.uAspect.value = W / H;
    for (const rt of [simA, simB]) { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); }
    renderer.setRenderTarget(null);
  }
  try { makeTargets(); } catch { supported = false; }
  if (renderer.getContext().getError() !== 0) { /* clear any pending error from probing */ }

  // pointer: where it is (in uv, y up), how fast it moves
  const ptr = { x: -5, y: -5, px: -5, py: -5, down: 0, seen: false };
  window.addEventListener("pointermove", (e) => {
    const { W, H } = stage.state;
    ptr.x = e.clientX / W; ptr.y = 1 - e.clientY / H; ptr.seen = true;
  }, { passive: true });
  window.addEventListener("pointerdown", () => { ptr.down = 1; }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { ptr.seen = false; });

  let steps = 0, lastStampStep = 0;
  const clearSim = () => { for (const rt of [simA, simB]) { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); } renderer.setRenderTarget(null); };
  function simStep(from, to, amp) {
    steps++;
    simMat.uniforms.uPrev.value = simA.texture; simMat.uniforms.uPos.value.copy(from); simMat.uniforms.uPos2.value.copy(to); simMat.uniforms.uAmp.value = amp;
    renderer.setRenderTarget(simB); renderer.render(simScene, quadCam); renderer.setRenderTarget(null);
    [simA, simB] = [simB, simA];
  }

  const tmp = new THREE.Vector2(), tmp2 = new THREE.Vector2();
  let sp = 0;                                         // smoothed pointer speed, px/s
  api.update = (dt, now) => {
    if (!supported) return;
    if (!api.enabled) return;
    const { W } = stage.state;
    let moved = 0;
    if (ptr.seen && ptr.px > -4) moved = Math.hypot((ptr.x - ptr.px) * W, (ptr.y - ptr.py) * stage.state.H);
    // The finger's pressure follows a smoothed speed, so it eases in and out: a frame in which the pointer happened not to
    // move (events and frames never line up exactly) no longer lets the dent flicker off and on.
    if (moved > 1) {                                    // the way the hand is travelling, smoothed
      const dx = (ptr.x - ptr.px) * W, dy = (ptr.y - ptr.py) * stage.state.H, l = Math.hypot(dx, dy), u = simMat.uniforms.uDir.value;
      u.set(u.x + (dx / l - u.x) * 0.25, u.y + (dy / l - u.y) * 0.25); if (u.lengthSq() < 1e-4) u.set(1, 0); else u.normalize();
    }
    const raw = moved / Math.max(dt, 1e-3);
    sp += (raw - sp) * (1 - Math.exp(-dt * 25));      // a short smoothing only: it must answer at once, but never blink off between two events
    const amp = Math.min(1.5, Math.pow(sp / 1100, 1.4)) * WATER.push + ptr.down * WATER.push * 0.8;   // a slow hand barely marks the cloth, a quick one drags it
    const wake = amp > 0.004;
    if (wake || api.active) {
      // one step of the simulation per frame, whatever the pointer does: the stroke since the last frame is a single soft line
      // the stroke of one frame is at most ~40 px long: a jump of the pointer must not paint a long bar
      const a = ptr.px > -4 ? tmp.set(ptr.px, ptr.py) : tmp.set(ptr.x, ptr.y);
      const from = a.clone();
      const { W: sw, H: sh } = stage.state, dx = (ptr.x - from.x) * sw, dy = (ptr.y - from.y) * sh, len = Math.hypot(dx, dy), maxLen = WATER.maxStroke;
      if (len > maxLen) from.set(ptr.x - (dx / len) * (maxLen / sw), ptr.y - (dy / len) * (maxLen / sh));
      simStep(wake ? from : tmp.set(-5, -5), wake ? tmp2.set(ptr.x, ptr.y) : tmp2.set(-5, -5), wake ? amp : 0);
      if (wake) api.stamps++;
    }
    if (wake) { api.lastActive = now; api.active = true; lastStampStep = steps; }
    else if (api.active && steps - lastStampStep > 110) { api.active = false; clearSim(); }   // waves have died: stop paying for the extra passes and wipe the leftovers
    ptr.px = ptr.seen ? ptr.x : -5; ptr.py = ptr.seen ? ptr.y : -5;
    ptr.down *= 0.5;
  };

  api.render = () => {
    const lensOn = api.lens.p > 0.0005;
    if (!supported || (!lensOn && (!api.enabled || !api.active))) { stage.render(); return; }
    passMat.uniforms.uLensP.value = api.lens.p; passMat.uniforms.uMood.value = api.lens.mood; passMat.uniforms.uTime.value = performance.now() / 1000;
    renderer.setRenderTarget(sceneRT); renderer.render(stage.scene, stage.camera); renderer.setRenderTarget(null);
    passMat.uniforms.uScene.value = sceneRT.texture; passMat.uniforms.uHeight.value = simA.texture;
    renderer.render(finalScene, quadCam);
  };
  const fitLens = () => {
    const { W, H } = stage.state;
    const R = Math.min(0.405, 0.49 * W / H);                       // in screen heights; on a tall phone the hole stays inside the screen
    passMat.uniforms.uLensR.value = R;
    document.documentElement.style.setProperty("--hole", `${Math.round(2 * R * H)}px`);
  };
  api.resize = () => { if (supported) { makeTargets(); fitLens(); } };
  api.peak = () => {      // for tests: the highest wave currently on the water
    if (!supported) return 0;
    const buf = new Uint16Array(simA.width * simA.height * 4);
    renderer.readRenderTargetPixels(simA, 0, 0, simA.width, simA.height, buf);
    let m = 0; const f = (h) => { const s = (h >> 15) ? -1 : 1, e = (h >> 10) & 31, fr = h & 1023; return e === 0 ? s * 5.960464477539063e-8 * fr : e === 31 ? 0 : s * Math.pow(2, e - 15) * (1 + fr / 1024); };
    for (let i = 0; i < buf.length; i += 4) m = Math.max(m, Math.abs(f(buf[i])));
    return m;
  };
  api.advance = (n) => { for (let i = 0; i < n; i++) simStep(tmp.set(-5, -5), tmp2.set(-5, -5), 0); };   // for tests: let the waves travel without the pointer
  api.splash = (ux, uy, amp = 0.5) => {     // a drop at a point (uv, y up): used when a card opens
    if (!supported || !api.enabled) return;
    simStep(tmp.set(ux, uy), tmp2.set(ux, uy), amp); api.stamps++; api.active = true; api.lastActive = performance.now() / 1000; lastStampStep = steps;
  };
  api.warm = () => {      // compile the programs and touch every texture once, while the loader still covers the page
    if (!supported) return;
    try {
      renderer.compile(simScene, quadCam); renderer.compile(finalScene, quadCam);
      simStep(tmp.set(-5, -5), tmp2.set(-5, -5), 0);
      renderer.setRenderTarget(sceneRT); renderer.render(stage.scene, stage.camera); renderer.setRenderTarget(null);
      passMat.uniforms.uScene.value = sceneRT.texture; passMat.uniforms.uHeight.value = simA.texture;
      renderer.render(finalScene, quadCam);
    } catch { /* a warm-up that fails costs nothing */ }
  };
  api.supported = () => supported;
  api.lensAvailable = () => supported;
  fitLens();
  stage.onResize(() => api.resize());
  return api;
}
