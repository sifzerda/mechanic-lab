import { intakeEffects } from "../src/mechanics/intakeSimulation.js";
import { test, expect } from "vitest";
test("healthy airflow",()=>expect(intakeEffects({}).torqueFactor).toBe(1));
test("blocked intake reduces full load torque",()=>expect(intakeEffects({airRestriction:1},1).torqueFactor).toBe(0));
test("vacuum leak affects idle more",()=>expect(intakeEffects({vacuumLeak:1},0).torqueFactor).toBeLessThan(intakeEffects({vacuumLeak:1},1).torqueFactor));
test("exhaust blockage increases pressure",()=>expect(intakeEffects({exhaustRestriction:1},1,6500).backPressure).toBe(80));
