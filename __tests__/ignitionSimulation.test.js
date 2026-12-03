import { describe, it, expect } from "vitest";
import { createIgnitionState, stepIgnition, ignitionHealth, timingEfficiency } from "../src/mechanics/ignitionSimulation.js";
import { createEngineState, stepEngine } from "../src/mechanics/engineSimulation.js";
const healthy = { cylinder1: 1, cylinder2: 1, cylinder3: 1, cylinder4: 1, timingOffset: 0 };
function run(settings = healthy, enabled = true) {
  const s = createIgnitionState();
  for (let i = 0; i < 120; i++) stepIgnition(s, settings, 1200, enabled, 1 / 120);
  return s;
}
describe("Ignition", () => {
  it("fires in 1-3-4-2 order", () => { const s = createIgnitionState(); const order = []; for (let i = 0; i < 4; i++) { stepIgnition(s, healthy, 1200, true, 1 / 40); order.push(s.lastCylinder); } expect(order).toEqual([1,3,4,2]); });
  it("counts forty healthy firing events per second at 1200 RPM", () => { expect(run().cylinders.reduce((n,c) => n+c.fires,0)).toBe(40); });
  it("counts dead cylinder misses", () => { const s = run({...healthy,cylinder1:0}); expect(s.cylinders[0].fires).toBe(0); expect(s.cylinders[0].misses).toBe(10); });
  it("reduces mean efficiency", () => { expect(ignitionHealth({...healthy,cylinder1:0})).toBe(0.75); });
  it("reduces torque factor and increases roughness", () => { const s=run({...healthy,cylinder1:0}); expect(s.factor).toBeLessThan(1); expect(s.vibration).toBeGreaterThan(0); });
  it("does not count when disabled", () => { expect(run(healthy,false).cylinders.every(c=>c.fires===0 && c.misses===0)).toBe(true); });
  it("has optimal timing at zero", () => { expect(timingEfficiency(0)).toBe(1); expect(timingEfficiency(-20)).toBeLessThan(1); });
  it("is reproducible with intermittent faults", () => { const settings={...healthy,cylinder2:0.5}; expect(run(settings)).toEqual(run(settings)); });
  it("cannot fire with all cylinders dead", () => { expect(ignitionHealth({ ...healthy,cylinder1:0,cylinder2:0,cylinder3:0,cylinder4:0 })).toBe(0); });
});

it("passes ignition loss through to combustion torque", () => {
  const spec = { idleRPM: 800, redlineRPM: 6500, maxTorque: 190, inertia: 0.25 };
  const settings = { compression: 1, damage: 0, torqueMultiplier: 1, frictionMultiplier: 1 };
  const a = createEngineState(spec), b = createEngineState(spec);
  stepEngine(a, spec, settings, { throttle: 1, ignitionFactor: 1 }, 1/120);
  stepEngine(b, spec, settings, { throttle: 1, ignitionFactor: 0.5 }, 1/120);
  expect(b.combustionTorque).toBeLessThan(a.combustionTorque);
});
