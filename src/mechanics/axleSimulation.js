// Independent per-wheel state; no persistence or extra rigid bodies.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const AXLE = Object.freeze({ ambient: 20, heatCapacity: 4500, cooling: .035, wearRate: .00012, maxDrag: 4200, maxVibration: 650 });
export function createAxleState(condition = 1) {
  return { configuredCondition: condition, wear: 0, temperature: AXLE.ambient, phase: 0, data: null };
}
export function stepAxle(state, settings, input, dt, scale = 1, secondaryDamage = false) {
  const condition = clamp(settings.bearingCondition, 0, 1);
  if (state.configuredCondition !== condition) { state.configuredCondition = condition; state.wear = 0; }
  const live = clamp(condition - state.wear, 0, 1);
  const damage = clamp(settings.axleDamage, 0, 1), imbalance = clamp(settings.imbalance, 0, 1), rim = clamp(settings.rimDamage, 0, 1);
  const time = Math.max(0, dt), mechanicalTime = time * clamp(scale, 1, 60);
  const omega = input.omega, radius = Math.max(.1, input.radius), load = Math.max(0, input.load);
  const seizure = clamp((.18 - live) / .18, 0, 1);
  const resistance = Math.min(AXLE.maxDrag, 520 * (1-live)**2 + 3200 * seizure + 120 * damage + 160 * rim);
  const contactDrag = input.contact ? resistance : 0;
  const heating = resistance * Math.abs(omega) * radius * .45 / AXLE.heatCapacity;
  const equilibrium = AXLE.ambient + heating / AXLE.cooling;
  state.temperature = clamp(equilibrium + (state.temperature-equilibrium)*Math.exp(-AXLE.cooling*mechanicalTime), AXLE.ambient, 240);
  if (secondaryDamage) state.wear = clamp(state.wear + AXLE.wearRate * Math.max(0, state.temperature-85)/60 * Math.min(1,Math.abs(omega)/20) * mechanicalTime, 0, condition);
  state.phase = (state.phase + omega * time) % (2*Math.PI);
  const vibration = input.contact ? Math.min(AXLE.maxVibration, load*.18, (imbalance*.07 + rim*.045 + damage*.025)*omega**2) : 0;
  state.data = { condition: clamp(condition-state.wear,0,1), temperature: state.temperature, wear: state.wear, seizure, drag: contactDrag, vibration, phase: state.phase, wobble: rim*.12 + damage*.035, runout: rim*.018, rpm: omega*30/Math.PI, contact: input.contact };
  return state.data;
}
