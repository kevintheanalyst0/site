// The WebGL stage: renderer, a camera where 1 world unit = 1 CSS px at z=0, and the floor grid.
import * as THREE from "../vendor/three/three.module.js";
import { floorVertex, floorFragment } from "./shaders.js";

export const FOV = 30;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 12000);

  const floorMat = new THREE.ShaderMaterial({
    vertexShader: floorVertex, fragmentShader: floorFragment, transparent: true, depthWrite: false,
    uniforms: { uCell: { value: 110 }, uFade: { value: 0 }, uScroll: { value: 0 } },
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14000, 9000), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -3200;
  floor.renderOrder = -1;
  scene.add(floor);

  const state = { W: 1, H: 1, dpr: 1 };
  let dprCap = 2;
  const listeners = new Set();
  function resize() {
    const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    Object.assign(state, { W, H, dpr });
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.set(0, 0, H / 2 / Math.tan((FOV * Math.PI) / 360));
    camera.updateProjectionMatrix();
    floor.position.y = -H * 0.34;
    listeners.forEach((fn) => fn(state));
  }
  window.addEventListener("resize", resize);
  resize();
  return {
    THREE, renderer, scene, camera, floor, floorMat, state,
    setDprCap: (cap) => { dprCap = cap; resize(); },
    onResize: (fn) => { listeners.add(fn); fn(state); },
    render: () => renderer.render(scene, camera),
  };
}
