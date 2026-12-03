// Four-stroke firing events, deterministic for reproducible fault experiments.
export const FIRING_ORDER = Object.freeze([1, 3, 4, 2]);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function timingEfficiency(offset = 0) {
  return clamp(1 - (offset / 35) ** 2, 0.15, 1);
}
export function ignitionHealth(settings) {
  return FIRING_ORDER.reduce((sum, id) => sum + clamp(settings[`cylinder${id}`], 0, 1), 0) / 4 * timingEfficiency(settings.timingOffset);
}
export function createIgnitionState() {
  return { phase: 0, next: 0, seed: 123456789, factor: 1, pulse: 1, vibration: 0, lastCylinder: null, cylinders: Array.from({ length: 4 }, (_, i) => ({ id: i + 1, fires: 0, misses: 0, last: null })) };
}
function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
export function stepIgnition(s, settings, rpm, enabled, dt) {
  const health = ignitionHealth(settings);
  if (!enabled || rpm <= 0 || !Number.isFinite(dt) || dt <= 0) {
    s.factor = health; s.pulse = 1; s.vibration = 0; return s.factor;
  }
  // Four firing opportunities per two crankshaft revolutions.
  s.phase += rpm / 30 * dt;
  while (s.phase >= 1) {
    s.phase -= 1;
    const id = FIRING_ORDER[s.next];
    s.next = (s.next + 1) % 4;
    const c = s.cylinders[id - 1];
    const success = random(s) < clamp(settings[`cylinder${id}`], 0, 1);
    if (success) c.fires++; else c.misses++;
    c.last = success; s.lastCylinder = id;
    s.pulse = success ? 1 : 0;
  }
  // Blend event ripple with mean efficiency to avoid aliasing at the physics rate.
  const target = (0.65 * health + 0.35 * s.pulse * timingEfficiency(settings.timingOffset));
  s.factor += (target - s.factor) * (1 - Math.exp(-35 * dt));
  s.vibration += ((1 - health) * 0.7 + (1 - s.pulse) * 0.3 - s.vibration) * (1 - Math.exp(-12 * dt));
  if (health === 0) s.factor = 0;
  return clamp(s.factor, 0, 1);
}
export function ignitionTelemetry(s, settings) {
  return { health: ignitionHealth(settings), timingOffset: settings.timingOffset, timingEfficiency: timingEfficiency(settings.timingOffset), factor: s.factor, vibration: s.vibration, lastCylinder: s.lastCylinder, cylinders: s.cylinders.map(c => ({ ...c, reliability: settings[`cylinder${c.id}`] })) };
}
