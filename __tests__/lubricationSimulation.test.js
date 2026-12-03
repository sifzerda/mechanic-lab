import { describe,it,expect } from "vitest";
import { createLubricationState,stepLubrication } from "../src/mechanics/lubricationSimulation.js";
const normal={pumpEfficiency:1}, input={running:true,rotating:true,rpm:3000,oil:1,engineTemperature:90};
function run(settings=normal,values=input,secondary=false,seconds=60){const s=createLubricationState();for(let i=0;i<seconds;i++)stepLubrication(s,settings,values,1,1,secondary);return s;}
describe("lubrication",()=>{
 it("starts with no pressure",()=>expect(createLubricationState().pressure).toBe(0));
 it("builds oil pressure",()=>expect(run().pressure).toBeGreaterThan(200));
 it("limits relief pressure",()=>expect(run(normal,{...input,rpm:6500}).pressure).toBeLessThanOrEqual(450));
 it("failed pump loses pressure",()=>expect(run({pumpEfficiency:0}).pressure).toBe(0));
 it("low oil reduces pressure",()=>expect(run(normal,{...input,oil:.05}).pressure).toBeLessThan(run().pressure));
 it("starvation increases friction",()=>expect(run({pumpEfficiency:0}).data.frictionTorque).toBeGreaterThan(run().data.frictionTorque));
 it("wear disabled by default",()=>expect(run({pumpEfficiency:0}).damage).toBe(0));
 it("healthy oil prevents damage",()=>expect(run(normal,input,true).damage).toBe(0));
 it("starvation causes seizure",()=>expect(run({pumpEfficiency:0},input,true).seized).toBe(true));
 it("seizure persists when pressure restored",()=>{const s=run({pumpEfficiency:0},input,true);stepLubrication(s,normal,input,1);expect(s.seized).toBe(true);});
 it("stopped engine loses pressure",()=>{const s=run();stepLubrication(s,normal,{...input,running:false,rotating:false},10);expect(s.pressure).toBeLessThan(1);});
 it("oil warms",()=>expect(run().temperature).toBeGreaterThan(20));
 it("oil cools when block cool",()=>{const s=run();const t=s.temperature;stepLubrication(s,normal,{running:false,rotating:false,engineTemperature:20},10);expect(s.temperature).toBeLessThan(t);});
 it("mechanical time accelerates wear",()=>{const a=createLubricationState(),b=createLubricationState();stepLubrication(a,{pumpEfficiency:0},input,1,1,true);stepLubrication(b,{pumpEfficiency:0},input,1,10,true);expect(b.damage).toBeGreaterThan(a.damage);});
});
