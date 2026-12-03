// Simplified five-speed gearbox and clutch control, independent of React/Rapier.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
export function createTransmissionState() {
  return { gear: 0, targetGear: 0, shifting: false, remaining: 0, cooldown: 0, engagement: 0, mode: null, lastShift: 0, rejected: null };
}
export function fluidEfficiency(level) { return 0.2 + 0.8 * clamp(level, 0, 1); }
export function stepTransmission(s, spec, settings, input, dt) {
  const { transmission, wheels, engine } = spec;
  const speed = Math.abs(input.speed), mode = input.mode === 'manual' ? 'manual' : 'automatic';
  const rpmFor = gear => speed / wheels.radius * 30 / Math.PI * Math.abs(transmission.ratios[gear] * transmission.finalDrive);
  if (s.mode !== mode) {
    s.mode = mode; s.targetGear = s.gear; s.shifting = false; s.remaining = 0; s.lastShift = input.shiftRequest ?? 0; s.rejected = null;
  }
  s.cooldown = Math.max(0, s.cooldown - dt);
  if (s.shifting) {
    s.remaining = Math.max(0, s.remaining - dt);
    if (s.remaining < 1e-8) { s.gear = s.targetGear; s.shifting = false; s.cooldown = 0.35; }
  }
  let target = s.gear;
  const shiftRequest = input.shiftRequest ?? 0;
  if (mode === 'manual') {
    if (shiftRequest !== s.lastShift) {
      s.lastShift = shiftRequest; s.rejected = null;
      if (s.shifting) s.rejected = 'Shift already in progress';
      else if (!input.clutch) s.rejected = 'Press clutch to shift';
      else target = input.neutral ? 0 : clamp(s.gear + (input.shiftDirection ?? 0), -1, 5);
    }
  } else if (!s.shifting && !s.cooldown) {
    s.rejected = null;
    if (speed < 0.35) target = input.demand > 0.04 ? 1 : input.demand < -0.04 ? -1 : 0;
    else if (input.speed < 0) target = -1;
    else if (s.gear < 1) target = 1;
    else if (rpmFor(s.gear) > 5100 && s.gear < 5) target++;
    else if (rpmFor(s.gear) < 1700 && s.gear > 1 && rpmFor(s.gear - 1) < 4800) target--;
  }
  if (!s.shifting && target !== s.gear) {
    if ((target === -1 && input.speed > 0.35) || (target > 0 && input.speed < -0.35)) s.rejected = 'Stop before changing direction';
    else if (target !== 0 && rpmFor(target) > engine.redlineRPM * 1.05) s.rejected = 'Shift would over-rev engine';
    else {
      s.targetGear = target; s.remaining = clamp(settings.shiftDelay, 0, 2);
      s.shifting = s.remaining > 0; s.engagement = 0;
      if (!s.shifting) { s.gear = target; s.cooldown = 0.35; }
    }
  }
  const ratio = transmission.ratios[s.gear] * transmission.finalDrive;
  const directionOK = speed < 0.35 || Math.sign(input.speed) === Math.sign(ratio);
  let desired = 0;
  if (!s.shifting && s.gear !== 0 && directionOK && !input.handbrake) {
    if (mode === 'manual') desired = input.clutch ? 0 : 1;
    else {
      const launch = Math.abs(input.demand) > 0.02 ? clamp((input.rpm - 700) / 1800, 0.12, 0.8) : 0;
      desired = Math.max(launch, clamp((speed - 0.6) / 4, 0, 1));
    }
  }
  s.engagement = desired === 0 ? 0 : damp(s.engagement, desired, 8, dt);
  const fluid = fluidEfficiency(input.fluid ?? 1);
  return { ratio, engagement: s.engagement * clamp(settings.clutchEfficiency, 0, 1), efficiency: transmission.efficiency * clamp(settings.efficiency, 0, 1) * fluid, fluidEfficiency: fluid, connected: !s.shifting && s.gear !== 0 && directionOK && !input.handbrake };
}
