// Scroll physics for the row, which loops: there is no start and no end. One number (current) chases another
// (target); velocity is derived from the chase and drives the twist of the ribbon. After a pause the target settles
// on the nearest whole card.

export function createScroller(getPitch) {
  const s = { target: 0, current: 0, velocity: 0, dragging: false, lastInput: 0, enabled: true };
  let last = 0, dragX = 0, dragY = 0, dragMoved = 0;
  const nudge = (dx) => { s.target += dx; s.lastInput = performance.now(); };

  window.addEventListener("wheel", (e) => {
    if (!s.enabled) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    nudge(d * (e.deltaMode === 1 ? 32 : 1) * 1.1);
  }, { passive: false });

  const down = (e) => { if (!s.enabled || (e.pointerType === "mouse" && e.button !== 0)) return; s.dragging = true; dragX = e.clientX; dragY = e.clientY; dragMoved = 0; };
  const setDragClass = () => document.documentElement.classList.toggle("dragging", s.dragging && dragMoved > 6);
  const move = (e) => {
    if (!s.dragging) return;
    const dx = e.clientX - dragX, dy = e.clientY - dragY; dragX = e.clientX; dragY = e.clientY;
    // a finger may swipe along either axis (up and down moves the row too, like the wheel); the larger movement wins
    const d = e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) ? dy : dx;
    dragMoved += Math.abs(d); nudge(-d * 1.15); setDragClass();
  };
  const up = () => { s.dragging = false; document.documentElement.classList.remove("dragging"); };
  document.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  // a drag must not count as a click on the card under it
  document.addEventListener("click", (e) => { if (dragMoved > 6) { e.preventDefault(); e.stopPropagation(); } dragMoved = 0; }, true);

  window.addEventListener("keydown", (e) => {
    if (!s.enabled || e.target.closest?.("#detail")) return;
    const p = getPitch();
    const near = Math.round(s.target / p) * p;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { s.target = near + p; s.lastInput = performance.now() + 400; }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { s.target = near - p; s.lastInput = performance.now() + 400; }
  });

  s.step = (dt) => {
    const now = performance.now();
    if (!s.dragging && now - s.lastInput > 140) {
      const p = getPitch(), near = Math.round(s.target / p) * p;
      s.target += (near - s.target) * Math.min(1, dt * 3.2);
    }
    const k = 1 - Math.exp(-dt * 7.5);
    s.current += (s.target - s.current) * k;
    const raw = (s.current - last) / Math.max(dt, 1e-3) / 1800;
    last = s.current;
    s.velocity += (Math.max(-1, Math.min(1, raw)) - s.velocity) * (1 - Math.exp(-dt * 9));
  };
  return s;
}
