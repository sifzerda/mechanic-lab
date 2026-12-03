import { describe,it,expect } from "vitest";
import { createCoolingState,stepCooling,thermalTorqueFactor } from "../src/mechanics/coolingSimulation.js";
const healthy={pumpEfficiency:1,radiatorEfficiency:1,fanEfficiency:1};
const running={running:true,rpm:3000,combustionTorque:100,coolant:1,speed:20,electricalSupply:true};
function run(settings=healthy,input=running,secondary=false){const s=createCoolingState();for(let i=0;i<600;i++)stepCooling(s,settings,input,1,1,secondary);return s;}
describe("cooling",()=>{
 it("starts at ambient",()=>expect(createCoolingState().temperature).toBe(20));
 it("running engine heats",()=>expect(run().temperature).toBeGreaterThan(20));
 it("failed pump raises temperature",()=>expect(run({...healthy,pumpEfficiency:0}).temperature).toBeGreaterThan(run().temperature));
 it("empty coolant stops flow",()=>expect(run(healthy,{...running,coolant:0}).data.flow).toBe(0));
 it("blocked radiator raises temperature",()=>expect(run({...healthy,radiatorEfficiency:0}).temperature).toBeGreaterThan(run().temperature));
 it("hot engine loses torque",()=>expect(thermalTorqueFactor(150)).toBeLessThan(1));
 it("normal engine retains torque",()=>expect(thermalTorqueFactor(90)).toBe(1));
 it("damage requires secondary setting",()=>expect(run({...healthy,pumpEfficiency:0}).damage).toBe(0));
 it("overheating causes optional damage",()=>expect(run({...healthy,pumpEfficiency:0},running,true).damage).toBeGreaterThan(0));
 it("stopped engine cools",()=>{const s=createCoolingState();s.temperature=100;stepCooling(s,healthy,{running:false},10);expect(s.temperature).toBeLessThan(100);});
 it("fan hysteresis",()=>{const s=createCoolingState();s.coolantTemperature=100;expect(stepCooling(s,healthy,{...running},.01).fan).toBe(true);s.coolantTemperature=94;expect(stepCooling(s,healthy,running,.01).fan).toBe(true);s.coolantTemperature=90;expect(stepCooling(s,healthy,running,.01).fan).toBe(false);});
});
