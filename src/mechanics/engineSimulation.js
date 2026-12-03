// Independent, dependency-free crankshaft model. All torques are Nm; time is seconds.
export const ENGINE_CURVE = Object.freeze([
  [0, 0], [800, 85], [1000, 105], [1500, 135], [2000, 155], [2500, 170],
  [3000, 182], [4000, 190], [4500, 187], [5000, 181], [5500, 174],
  [6000, 170], [6500, 161.5],
].map(Object.freeze));
export const ENGINE_TUNING = Object.freeze({
  throttleOpen: 5, throttleClose: 9, idleGain: 0.13, idleTorqueLimit: 55,
  limiterHysteresis: 250, stallRPM: 450, clutchGain: 3, clutchCapacity: 300,
  upshiftRPM: 5300, downshiftRPM: 1800, shiftCooldown: 0.45,
});
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
export const rpmToOmega = (rpm) => rpm * Math.PI / 30;
export const omegaToRPM = (omega) => omega * 30 / Math.PI;
export function torqueAtRPM(rpm) {
  const speed = clamp(rpm, 0, 6500);
  for (let i = 1; i < ENGINE_CURVE.length; i++) {
    const [r0, t0] = ENGINE_CURVE[i - 1], [r1, t1] = ENGINE_CURVE[i];
    if (speed <= r1) return t0 + (t1 - t0) * (speed - r0) / (r1 - r0);
  }
  return ENGINE_CURVE.at(-1)[1];
}
export function normalFriction(rpm) { return 8 + Math.max(0, rpm) * 0.003; }
export function engineHealth(settings) {
  return clamp(settings.compression, 0, 1) * (1 - clamp(settings.damage, 0, 1));
}
export function createEngineState(spec) {
  return { omega: rpmToOmega(spec.idleRPM), throttle: 0, running: true, limiter: false,
    combustionTorque: 0, frictionTorque: 0, netTorque: 0, clutchTorque: 0, powerKW: 0,
    shaftPowerKW: 0, load: 0, idleTorque: 0, clutchEngagement: 0, stalledReason: null };
}
export function stepEngine(state, spec, settings, input, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return state;
  // Fixed-step caller; substep larger standalone calls for stability.
  const steps = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < steps; i++) tick(state, spec, settings, input, dt / steps);
  return state;
}
function tick(s, spec, settings, input, dt) {
  const demand = clamp(input.throttle ?? 0, 0, 1);
  const health = engineHealth(settings);
  const multiplier = clamp(settings.torqueMultiplier, 0, 2);
  const capacity = health * multiplier * clamp(input.ignitionFactor ?? 1, 0, 1);
  const fuel = input.fuelAvailable !== false;
  // Until the starter system arrives, restart automatically on a new accelerator request
  // if combustion is viable. A held accelerator cannot repeatedly restart a stalled engine.
  if (demand < 0.02) s.restartArmed = true;
  if (!input.externalIgnition && !s.running && demand > 0.05 && s.restartArmed && fuel && capacity >= 0.22) {
    s.running = true; s.omega = rpmToOmega(spec.idleRPM); s.stalledReason = null; s.restartArmed = false;
  }
  if (input.externalIgnition && !input.electricalSupply) { s.running = false; s.stalledReason = null; }
  if (!fuel || capacity <= 0.001) {
    s.running = false; s.stalledReason = fuel ? "Combustion failure" : "Fuel starvation";
    s.restartArmed = demand < 0.02;
  }
  s.throttle = damp(s.throttle, demand, demand > s.throttle ? ENGINE_TUNING.throttleOpen : ENGINE_TUNING.throttleClose, dt);
  const rpm = omegaToRPM(s.omega);
  if (rpm >= spec.redlineRPM) s.limiter = true;
  else if (rpm <= spec.redlineRPM - ENGINE_TUNING.limiterHysteresis) s.limiter = false;
  const baseline = normalFriction(rpm);
  const pumping = (1 - s.throttle) * (5 + rpm * 0.005);
  const friction = clamp(input.extraFrictionTorque ?? 0, 0, 200) + (baseline + pumping) * clamp(settings.frictionMultiplier, 0, 2) + clamp(settings.damage, 0, 1) * (8 + rpm * 0.002);
  const available = (torqueAtRPM(rpm) * spec.maxTorque / 190 + baseline) * capacity;
  // Feed-forward idle torque compensates healthy friction; feedback recovers from load.
  const idleRequest = clamp(normalFriction(spec.idleRPM) + 5 + spec.idleRPM * 0.005 + (spec.idleRPM - rpm) * ENGINE_TUNING.idleGain, 0, ENGINE_TUNING.idleTorqueLimit) * capacity;
  s.idleTorque = s.running && !s.limiter ? idleRequest * (1 - s.throttle) : 0;
  s.combustionTorque = s.running && !s.limiter ? available * s.throttle + s.idleTorque : 0;
  s.frictionTorque = s.omega > 0 ? friction : 0;
  s.netTorque = s.combustionTorque - s.frictionTorque;
  const engagement = clamp(input.engagement ?? 0, 0, 1);
  const clutchCapacity = ENGINE_TUNING.clutchCapacity * engagement;
  const shaftOmega = Math.max(0, input.shaftOmega ?? 0);
  s.clutchEngagement = engagement;
  s.clutchTorque = clamp((s.omega - shaftOmega) * ENGINE_TUNING.clutchGain * engagement, -clutchCapacity, clutchCapacity);
  // A stopped engine cannot supply positive drive torque.
  if (!s.running) s.clutchTorque = Math.min(0, s.clutchTorque);
  s.omega = clamp(s.omega + (s.netTorque - s.clutchTorque) / Math.max(0.05, spec.inertia) * dt, 0, rpmToOmega(spec.redlineRPM * 1.25));
  if (s.running && omegaToRPM(s.omega) < ENGINE_TUNING.stallRPM) {
    s.running = false; s.stalledReason = "Engine stalled"; s.restartArmed = demand < 0.02; s.clutchTorque = Math.min(0, s.clutchTorque);
  }
  s.powerKW = s.netTorque * s.omega / 1000;
  s.shaftPowerKW = s.clutchTorque * shaftOmega / 1000;
  s.load = clamp(Math.max(0, s.clutchTorque) / Math.max(1, available), 0, 1);
}
export function createGearState() { return { gear: 0, cooldown: 0 }; }
// Interim automatic coupling. Stage 7 replaces this with a full transmission model.
export function selectGear(state, spec, signedSpeed, demand, dt) {
  state.cooldown = Math.max(0, state.cooldown - dt);
  const speed = Math.abs(signedSpeed);
  if (speed < 0.4) {
    state.gear = demand > 0.04 ? 1 : demand < -0.04 ? -1 : 0;
    state.cooldown = 0;
    return state.gear;
  }
  if (signedSpeed < -0.4) { state.gear = -1; return -1; }
  if (state.gear < 1) state.gear = 1;
  const wheelRPM = omegaToRPM(speed / spec.wheels.radius);
  const rpm = wheelRPM * spec.transmission.ratios[state.gear] * spec.transmission.finalDrive;
  if (!state.cooldown) {
    if (rpm > ENGINE_TUNING.upshiftRPM && state.gear < 5) { state.gear++; state.cooldown = ENGINE_TUNING.shiftCooldown; }
    else if (rpm < ENGINE_TUNING.downshiftRPM && state.gear > 1) { state.gear--; state.cooldown = ENGINE_TUNING.shiftCooldown; }
  }
  return state.gear;
}
export function engineTelemetry(s) {
  return { rpm: omegaToRPM(s.omega), engineRunning: s.running, engineData: {
    throttle: s.throttle, combustionTorque: s.combustionTorque, frictionTorque: s.frictionTorque,
    netTorque: s.netTorque, clutchTorque: s.clutchTorque, powerKW: s.powerKW,
    shaftPowerKW: s.shaftPowerKW, load: s.load, idleTorque: s.idleTorque,
    clutchEngagement: s.clutchEngagement, limiter: s.limiter, stalledReason: s.stalledReason,
  } };
}
