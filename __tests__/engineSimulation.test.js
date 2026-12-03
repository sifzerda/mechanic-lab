import { describe, it, expect } from "vitest";
import { createEngineState, stepEngine, torqueAtRPM, rpmToOmega, omegaToRPM, createGearState, selectGear, engineTelemetry } from "../src/mechanics/engineSimulation.js";

const spec = { idleRPM: 800, redlineRPM: 6500, maxTorque: 190, inertia: 0.25 };
const healthy = { torqueMultiplier: 1, compression: 1, frictionMultiplier: 1, damage: 0 };
const dt = 1 / 120;
const run = (state, settings = healthy, input = {}, seconds = 1, config = spec) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) stepEngine(state, config, settings, input, dt);
  return state;
};
function atRPM(rpm) { const s = createEngineState(spec); s.omega = rpmToOmega(rpm); return s; }

describe("Petrol engine", () => {
  it("interpolates torque between curve points", () => expect(torqueAtRPM(3500)).toBeCloseTo(186));
  it("produces 190 Nm peak reference torque", () => expect(torqueAtRPM(4000)).toBe(190));
  it("converts RPM to angular velocity and back", () => expect(omegaToRPM(rpmToOmega(3500))).toBeCloseTo(3500));
  it("maintains a healthy unloaded idle", () => expect(omegaToRPM(run(createEngineState(spec), healthy, {}, 5).omega)).toBeCloseTo(800, 1));
  it("opens the throttle gradually", () => { const s = run(createEngineState(spec), healthy, { throttle: 1 }, 0.1); expect(s.throttle).toBeGreaterThan(0); expect(s.throttle).toBeLessThan(1); });
  it("revs more slowly with greater crank inertia", () => { const a = run(createEngineState(spec), healthy, { throttle: 1 }, 0.25); const b = run(createEngineState(spec), healthy, { throttle: 1 }, 0.25, { ...spec, inertia: 0.5 }); expect(a.omega).toBeGreaterThan(b.omega); });
  it("reduces combustion torque with compression loss", () => { const a = atRPM(3000), b = atRPM(3000); a.throttle = b.throttle = 1; stepEngine(a, spec, healthy, { throttle: 1 }, dt); stepEngine(b, spec, { ...healthy, compression: 0.5 }, { throttle: 1 }, dt); expect(b.combustionTorque).toBeCloseTo(a.combustionTorque / 2); });
  it("adds friction when internal friction is increased", () => { const a = atRPM(3000), b = atRPM(3000); stepEngine(a, spec, healthy, {}, dt); stepEngine(b, spec, { ...healthy, frictionMultiplier: 2 }, {}, dt); expect(b.frictionTorque).toBeGreaterThan(a.frictionTorque); });
  it("reduces torque and adds friction when damaged", () => { const a = atRPM(3000), b = atRPM(3000); a.throttle = b.throttle = 1; stepEngine(a, spec, healthy, { throttle: 1 }, dt); stepEngine(b, spec, { ...healthy, damage: 0.5 }, { throttle: 1 }, dt); expect(b.netTorque).toBeLessThan(a.netTorque); expect(b.frictionTorque).toBeGreaterThan(a.frictionTorque); });
  it("cuts combustion at the redline", () => { const s = atRPM(6500); stepEngine(s, spec, healthy, { throttle: 1 }, dt); expect(s.limiter).toBe(true); expect(s.combustionTorque).toBe(0); });
  it("resumes combustion below limiter hysteresis", () => { const s = atRPM(6200); s.limiter = true; stepEngine(s, spec, healthy, { throttle: 1 }, dt); expect(s.limiter).toBe(false); expect(s.combustionTorque).toBeGreaterThan(0); });
  it("transmits positive torque under clutch load", () => { const s = atRPM(3000); stepEngine(s, spec, healthy, { throttle: 1, engagement: 1, shaftOmega: rpmToOmega(2500) }, dt); expect(s.clutchTorque).toBeGreaterThan(0); });
  it("produces negative clutch torque when back-driven", () => { const s = atRPM(2500); stepEngine(s, spec, healthy, { engagement: 1, shaftOmega: rpmToOmega(3000) }, dt); expect(s.clutchTorque).toBeLessThan(0); });
  it("disconnects torque with an open clutch", () => { const s = atRPM(3000); stepEngine(s, spec, healthy, { throttle: 1, engagement: 0 }, dt); expect(s.clutchTorque).toBe(0); });
  it("stops combustion without fuel", () => { const s = run(createEngineState(spec), healthy, { fuelAvailable: false }); expect(s.running).toBe(false); expect(s.stalledReason).toBe("Fuel starvation"); expect(s.combustionTorque).toBe(0); });
  it("cannot propel a car with complete compression loss", () => { const s = run(createEngineState(spec), { ...healthy, compression: 0 }, { throttle: 1, engagement: 1 }); expect(s.running).toBe(false); expect(s.clutchTorque).toBeLessThanOrEqual(0); });
  it("restarts after a fresh throttle request when fuel returns", () => { const s = run(createEngineState(spec), healthy, { fuelAvailable: false }); run(s, healthy, { fuelAvailable: true, throttle: 1 }, 0.1); expect(s.running).toBe(true); });
  it("keeps free-rev simulation finite", () => { const s = run(createEngineState(spec), healthy, { throttle: 1 }, 15); expect(Number.isFinite(s.omega)).toBe(true); expect(omegaToRPM(s.omega)).toBeLessThan(6800); });
  it("reports signed shaft power", () => { const s = atRPM(2500); stepEngine(s, spec, healthy, { engagement: 1, shaftOmega: rpmToOmega(3000) }, dt); expect(engineTelemetry(s).engineData.shaftPowerKW).toBeLessThan(0); });
});

describe("Interim automatic coupling", () => {
  const car = { wheels: { radius: 0.32 }, transmission: { finalDrive: 3.9, ratios: { "-1": -3.3, 0: 0, 1: 3.6, 2: 2.1, 3: 1.4, 4: 1, 5: 0.8 } } };
  it("selects neutral at rest", () => expect(selectGear(createGearState(), car, 0, 0, dt)).toBe(0));
  it("selects forward and reverse at rest", () => { expect(selectGear(createGearState(), car, 0, 1, dt)).toBe(1); expect(selectGear(createGearState(), car, 0, -1, dt)).toBe(-1); });
  it("does not select reverse while moving forward", () => expect(selectGear(createGearState(), car, 5, -1, dt)).toBeGreaterThan(0));
  it("upshifts when shaft RPM reaches the threshold", () => { const s = { gear: 1, cooldown: 0 }; expect(selectGear(s, car, 15, 1, dt)).toBe(2); });
  it("uses a cooldown to prevent rapid consecutive shifts", () => { const s = { gear: 1, cooldown: 0 }; selectGear(s, car, 30, 1, dt); expect(selectGear(s, car, 30, 1, dt)).toBe(2); });
});
