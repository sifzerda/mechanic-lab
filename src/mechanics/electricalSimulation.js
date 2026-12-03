// Educational 12 V lead-acid equivalent circuit. Positive battery current = charging.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const ELECTRICAL = Object.freeze({ capacityAh: 60, baseLoad: 12, headlights: 10, accessories: 15, parkedLoad: 0.03, maximumDrain: 43.2, starterAmps: 180, alternatorAmps: 90, regulatedVoltage: 14.2, minimumCrankVoltage: 8.5, minimumRunVoltage: 9, startRPM: 220, maxCrankSeconds: 5 });
export function createElectricalState() {
  return { ignition: false, headlights: false, accessories: false, cranking: false, crankTime: 0, crankRPM: 0, voltage: 12.6, openVoltage: 12.6, batteryCurrent: 0, alternatorCurrent: 0, loadCurrent: 0, starterCurrent: 0, charging: false, status: 'Ignition off' };
}
export function stepElectrical(s, settings, charge, input, dt, scale = 1, capacityAh = ELECTRICAL.capacityAh) {
  const c = ELECTRICAL;
  charge = clamp(charge, 0, 1);
  scale = Number.isFinite(scale) ? clamp(scale, 1, 60) : 1;
  dt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  const condition = clamp(settings.condition, 0, 1);
  const starter = clamp(settings.starterEfficiency, 0, 1);
  const alternator = clamp(settings.alternatorEfficiency, 0, 1);
  const capacity = Math.max(1, capacityAh * (0.25 + 0.75 * condition));
  const running = Boolean(input.running && s.ignition);
  const requested = Boolean(input.startHeld && s.ignition && !running && input.safeToStart);
  if (!input.startHeld) s.crankTime = 0;
  s.openVoltage = 11.5 + 1.2 * charge;
  const resistance = 0.012 + 0.065 * (1 - condition) + 0.04 * (1 - charge);
  s.loadCurrent = (s.ignition ? c.baseLoad : c.parkedLoad) + (s.headlights ? c.headlights : 0) + (s.accessories ? c.accessories : 0) + c.maximumDrain * clamp(settings.parasiticDrain, 0, 1);
  s.starterCurrent = requested && s.crankTime < c.maxCrankSeconds && charge > 0.005 && starter > 0.02 ? c.starterAmps : 0;
  const available = running ? c.alternatorAmps * alternator * clamp((input.rpm ?? 0) / 1500, 0, 1) : 0;
  // Regulator supplies the loads first and then the battery, limited by alternator capacity.
  const acceptance = charge < 0.9999 ? Math.max(0, (c.regulatedVoltage - s.openVoltage) / resistance) * condition : 0;
  s.alternatorCurrent = Math.min(available, s.loadCurrent + acceptance);
  s.batteryCurrent = s.alternatorCurrent - s.loadCurrent - s.starterCurrent;
  s.voltage = clamp(s.openVoltage + s.batteryCurrent * resistance, 0, c.regulatedVoltage);
  if (charge <= 0 && s.batteryCurrent < 0) s.voltage = available >= s.loadCurrent ? c.regulatedVoltage : 0;
  if (running && available >= s.loadCurrent && alternator > 0 && charge >= 0.9999) s.voltage = c.regulatedVoltage;
  s.charging = s.batteryCurrent > 0.01;
  s.cranking = requested && s.starterCurrent > 0 && s.voltage >= c.minimumCrankVoltage;
  if (requested) s.crankTime += dt;
  const target = s.cranking ? 330 * starter * clamp((s.voltage - 7) / 4, 0, 1) : 0;
  s.crankRPM += (target - s.crankRPM) * (1 - Math.exp(-6 * dt));
  if (!s.cranking) s.crankRPM = 0;
  const canFire = s.cranking && s.crankRPM >= c.startRPM && input.canFire;
  s.status = !s.ignition ? 'Ignition off' : running ? (s.voltage < c.minimumRunVoltage ? 'Electrical supply failure' : s.charging ? 'Charging' : 'Engine running') : !input.startHeld ? 'Ready to start' : !input.safeToStart ? 'Select neutral or disengage clutch' : s.crankTime >= c.maxCrankSeconds ? 'Release starter and retry' : starter <= 0.02 ? 'Starter failed' : !s.cranking ? 'Insufficient battery power' : canFire ? 'Starting' : !input.canFire && s.crankRPM >= c.startRPM ? 'Cranking — combustion unavailable' : 'Cranking';
  // Starter events remain real-time; only background consumption/charging is accelerated.
  const ampSeconds = (s.alternatorCurrent - s.loadCurrent) * dt * scale - s.starterCurrent * dt;
  return { charge: clamp(charge + ampSeconds / (capacity * 3600), 0, 1), canFire, electricalSupply: s.ignition && s.voltage >= c.minimumRunVoltage };
}
