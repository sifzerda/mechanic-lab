import { describe, it, expect } from "vitest";
import { createElectricalState, stepElectrical } from "../src/mechanics/electricalSimulation.js";
import { createEngineState, stepEngine } from "../src/mechanics/engineSimulation.js";
const defaults = { condition: 1, starterEfficiency: 1, alternatorEfficiency: 1, parasiticDrain: 0 };
const normal = { running: false, rpm: 0, startHeld: false, safeToStart: true, canFire: true };
function simulate({ charge = 1, settings = {}, input = {}, ignition = true, headlights = false, accessories = false, seconds = 1, scale = 1 } = {}) {
  const state = Object.assign(createElectricalState(), { ignition, headlights, accessories });
  let result, fired = false;
  for (let i = 0; i < seconds * 120; i++) {
    result = stepElectrical(state, { ...defaults, ...settings }, charge, { ...normal, ...input }, 1 / 120, scale);
    charge = result.charge;
    fired ||= result.canFire;
  }
  return { state, charge, fired, result };
}
describe("Electrical simulation", () => {
  it("starts a healthy engine after cranking", () => { expect(simulate({ input: { startHeld: true } }).fired).toBe(true); });
  it("requires ignition", () => { expect(simulate({ ignition: false, input: { startHeld: true } }).fired).toBe(false); });
  it("cannot crank a flat battery", () => { const r = simulate({ charge: 0, input: { startHeld: true } }); expect(r.fired).toBe(false); expect(r.state.voltage).toBe(0); });
  it("cannot start with a failed starter", () => { expect(simulate({ settings: { starterEfficiency: 0 }, input: { startHeld: true } }).fired).toBe(false); });
  it("weak battery sags under load", () => { expect(simulate({ settings: { condition: 0.35 }, input: { startHeld: true } }).state.voltage).toBeLessThan(8.5); });
  it("prevents cranking in unsafe gear conditions", () => { expect(simulate({ input: { startHeld: true, safeToStart: false } }).state.starterCurrent).toBe(0); });
  it("cannot start without combustion", () => { expect(simulate({ input: { startHeld: true, canFire: false } }).fired).toBe(false); });
  it("charges a partially discharged battery", () => { const r = simulate({ charge: 0.5, input: { running: true, rpm: 2000 } }); expect(r.charge).toBeGreaterThan(0.5); expect(r.state.charging).toBe(true); });
  it("failed alternator discharges while running", () => { const r = simulate({ settings: { alternatorEfficiency: 0 }, input: { running: true, rpm: 2000 } }); expect(r.charge).toBeLessThan(1); expect(r.state.alternatorCurrent).toBe(0); });
  it("accessories increase current consumption", () => { expect(simulate({ headlights: true, accessories: true }).state.loadCurrent).toBeGreaterThan(simulate().state.loadCurrent); });
  it("parasitic drain works while parked", () => { expect(simulate({ ignition: false, settings: { parasiticDrain: 1 } }).charge).toBeLessThan(simulate({ ignition: false }).charge); });
  it("accelerates background discharge", () => { expect(simulate({ scale: 60 }).charge).toBeLessThan(simulate().charge); });
  it("does not accelerate crank timing", () => { expect(simulate({ scale: 60, input: { startHeld: true } }).state.crankTime).toBeCloseTo(1); });
  it("cuts starter current after timeout", () => { expect(simulate({ seconds: 6, input: { startHeld: true, canFire: false } }).state.starterCurrent).toBe(0); });
  it("does not crank an already running engine", () => { expect(simulate({ input: { startHeld: true, running: true, rpm: 1000 } }).state.starterCurrent).toBe(0); });
  it("clamps battery charge to its capacity", () => { expect(simulate({ input: { running: true, rpm: 3000 }, scale: 60 }).charge).toBeLessThanOrEqual(1); });
});

describe("External ignition integration", () => {
  const spec = { idleRPM: 800, redlineRPM: 6500, maxTorque: 190, inertia: 0.25 };
  const settings = { compression: 1, damage: 0, torqueMultiplier: 1, frictionMultiplier: 1 };
  it("does not automatically restart on throttle in external ignition mode", () => {
    const state = createEngineState(spec);
    state.running = false; state.omega = 0; state.restartArmed = true;
    stepEngine(state, spec, settings, { externalIgnition: true, electricalSupply: true, throttle: 1 }, 0.5);
    expect(state.running).toBe(false);
    expect(state.omega).toBe(0);
  });
  it("cuts combustion when electrical supply is lost", () => {
    const state = createEngineState(spec);
    stepEngine(state, spec, settings, { externalIgnition: true, electricalSupply: false, throttle: 1 }, 0.1);
    expect(state.running).toBe(false);
    expect(state.combustionTorque).toBe(0);
  });
});
