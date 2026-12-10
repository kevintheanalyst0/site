// Keeps the site smooth on modest machines. It watches the frame time and, only if the machine cannot keep up, steps
// the experience down one level at a time:
//   0 full   1 lighter pixels (the picture is drawn at a lower resolution)   2 no ripples   3 the plain list
// A level, once given up, is not taken back: a stutter-and-recover loop is worse than a calm lower level.
// `?quality=N` forces a level (used by the tests and handy for trying a weak machine).

export const LEVELS = ["full", "lighter pixels", "no ripples", "plain list"];

export function createGovernor({ stage, water, goPlain, params }) {
  const state = { level: 0, ema: 16.7, bad: 0, since: performance.now() };
  const api = { state, level: () => state.level };

  function apply(level) {
    state.level = level;
    if (level >= 1) stage.setDprCap(1.25);
    if (level >= 2) { water.enabled = false; water.slow = true; }
    if (level >= 3) goPlain();
    state.bad = 0; state.since = performance.now();
    document.documentElement.dataset.quality = String(level);
  }

  const forced = params.get("quality");
  if (forced !== null && /^[0-3]$/.test(forced)) apply(Number(forced));
  else if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2) apply(1);   // a modest machine starts a step lower

  api.update = (dt, now) => {
    if (forced !== null) return;
    state.ema += (dt * 1000 - state.ema) * 0.06;
    if (document.hidden || performance.now() - state.since < 3000) return;      // give each level time to settle
    state.bad = state.ema > 34 ? state.bad + 1 : Math.max(0, state.bad - 2);
    if (state.bad > 100 && state.level < 3) apply(state.level + 1);
  };
  return api;
}
