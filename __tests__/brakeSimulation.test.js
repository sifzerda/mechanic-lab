import { describe,it,expect } from "vitest";
import { createBrakeState, hydraulicPressure, brakeFade, stepBrake } from "../src/mechanics/brakeSimulation.js";
const h={initialBrakeFluid:1,brakePressure:1}, b={efficiency:1,padCondition:1,caliperSeizure:0}, input={pressure:1,maxForce:3000,speed:20,traction:3000};
describe("brakes",()=>{
 it("normal hydraulic pressure",()=>expect(hydraulicPressure(h,1,true)).toBe(1));
 it("empty fluid",()=>expect(hydraulicPressure({...h,initialBrakeFluid:0},1,true)).toBe(0));
 it("failed master cylinder",()=>expect(hydraulicPressure({...h,masterCylinderCondition:0},1,true)).toBe(0));
 it("air reduces pressure",()=>expect(hydraulicPressure({...h,airInLines:1},1,true)).toBeLessThan(.2));
 it("engine off reduces assistance",()=>expect(hydraulicPressure(h,1,false)).toBe(.35));
 it("cold brakes do not fade",()=>expect(brakeFade(20)).toBe(1));
 it("hot brakes fade",()=>expect(brakeFade(600)).toBeLessThan(1));
 it("brakes heat during motion",()=>expect(stepBrake(createBrakeState(),b,input,1).temperature).toBeGreaterThan(20));
 it("no pressure means no service force",()=>expect(stepBrake(createBrakeState(),b,{...input,pressure:0},1).serviceForce).toBe(0));
 it("seized caliper drags",()=>expect(stepBrake(createBrakeState(),{...b,caliperSeizure:1},{...input,pressure:0},1).dragForce).toBeGreaterThan(0));
 it("parking brake independent of hydraulics",()=>expect(stepBrake(createBrakeState(),b,{...input,pressure:0,handbrakeForce:1000},1).parkingForce).toBe(1000));
 it("wear enabled",()=>expect(stepBrake(createBrakeState(),b,input,1,60,true).wear).toBeGreaterThan(0));
 it("wear disabled",()=>expect(stepBrake(createBrakeState(),b,input,1,60,false).wear).toBe(0));
 it("stationary brakes cool",()=>{const s=createBrakeState();s.temperature=200;expect(stepBrake(s,b,{...input,speed:0},1).temperature).toBeLessThan(200);});
});
