// Educational open differential with virtual wheel spin. No separate rigid bodies.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const DRIVETRAIN = Object.freeze({ tractionScale: 0.65, wheelInertia: 1.2, spinDecay: 8, maxSpinOmega: 180, cvDrag: 120, differentialDrag: 80, cvPulseHz: 8 });
export function createDrivetrainState() { return { spin: [0, 0], spinAngle: [0, 0], phase: 0, data: null }; }
export function drivetrainHealth(settings) { return clamp(settings.driveshaftCondition, 0, 1) * clamp(settings.differentialEfficiency, 0, 1) * clamp(settings.cvJointCondition, 0, 1); }
export function tractionCapacity(wheel, radius) {
  if (!wheel.contact) return 0;
  const budget = Math.max(0, wheel.load) * Math.max(0, wheel.grip) * DRIVETRAIN.tractionScale;
  const lateral = Math.min(budget, Math.abs(wheel.lateralForce ?? 0));
  return Math.sqrt(Math.max(0, budget ** 2 - lateral ** 2)) * radius;
}
export function stepDrivetrain(state, settings, input, dt) {
  const { wheels, radius, axleTorque, roadSpeed, steering } = input;
  const health = drivetrainHealth(settings);
  state.phase = (state.phase + dt * DRIVETRAIN.cvPulseHz * 2 * Math.PI) % (2 * Math.PI);
  const wear = 1 - clamp(settings.cvJointCondition, 0, 1);
  const pulse = 1 - wear * Math.min(1, Math.abs(steering) / 0.6) * 0.35 * (1 + Math.sin(state.phase)) / 2;
  const demand = axleTorque * health * pulse;
  const capacities = wheels.map(w => tractionCapacity(w, w.radius ?? radius) * clamp(w.condition, 0, 1));
  // Both sides receive equal usable torque, limited by the weaker side.
  const shared = Math.min(Math.abs(demand) / 2, ...capacities);
  const direction = Math.sign(demand);
  const output = direction * shared;
  const result = wheels.map((w, i) => {
    const excess = Math.max(0, Math.abs(demand) / 2 - capacities[i]);
    const target = direction * Math.min(DRIVETRAIN.maxSpinOmega, excess / DRIVETRAIN.wheelInertia / DRIVETRAIN.spinDecay);
    state.spin[i] += (target - state.spin[i]) * (1 - Math.exp(-DRIVETRAIN.spinDecay * dt));
    if (Math.abs(state.spin[i]) < 0.01) state.spin[i] = 0;
    state.spinAngle[i] = (state.spinAngle[i] + state.spin[i] * dt) % (2 * Math.PI);
    const effectiveRadius = w.radius ?? radius;
    const rollingOmega = (w.roadSpeed ?? roadSpeed) / effectiveRadius;
    const omega = rollingOmega + state.spin[i];
    return { id: i === 0 ? 'FL' : 'FR', torque: output, capacity: capacities[i], contact: w.contact, rpm: omega * 30 / Math.PI, slip: state.spin[i] * effectiveRadius / Math.max(1, Math.abs(w.roadSpeed ?? roadSpeed), Math.abs(omega * effectiveRadius)), spinOmega: state.spin[i] };
  });
  const drag = health > 0 ? wear * DRIVETRAIN.cvDrag + (1 - clamp(settings.differentialEfficiency, 0, 1)) * DRIVETRAIN.differentialDrag : 0;
  state.data = { inputTorque: axleTorque, availableTorque: demand, outputTorque: output * 2, efficiency: health, drag, limited: Math.abs(demand) / 2 > shared + 1, wheels: result, averageOmega: result.reduce((sum, w) => sum + w.rpm * Math.PI / 30, 0) / 2 };
  return state.data;
}
