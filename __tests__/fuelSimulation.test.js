import { createFuelState, stepFuel } from "../src/mechanics/fuelSimulation.js";
import { test, expect } from "vitest";
const settings={pumpEfficiency:1,injectorEfficiency:1};
const input={level:1,ignition:true,running:true,rpm:3000,torque:100,throttle:1};
test("healthy pump supplies fuel",()=>expect(stepFuel(createFuelState(),settings,input,2).delivery).toBeCloseTo(1));
test("failed pump starves engine",()=>expect(stepFuel(createFuelState(),{...settings,pumpEfficiency:0},input,2).available).toBe(false));
test("running consumes fuel",()=>expect(stepFuel(createFuelState(),settings,input,2).level).toBeLessThan(1));
test("empty tank cannot supply fuel",()=>expect(stepFuel(createFuelState(),settings,{...input,level:0},2).available).toBe(false));
