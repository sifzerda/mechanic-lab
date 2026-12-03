import { describe,it,expect } from "vitest";
import { createSteeringState,stepSteering } from "../src/mechanics/steeringSimulation.js";
const settings={assistance:1,maxAngle:35,backlash:0,toeOffset:0,rackCondition:1,returnStrength:1};
const input={target:.3,left:.32,right:.28,speed:10};
const run=(cfg={},i=input,n=120)=>{const s=createSteeringState();for(let j=0;j<n;j++)stepSteering(s,{...settings,...cfg},i,1/120);return s;};
describe("steering simulation",()=>{
 it("tracks healthy demand",()=>expect(run().rack).toBeCloseTo(.3,3));
 it("preserves angle difference",()=>expect(run().data.left-run().data.right).toBeCloseTo(.04));
 it("loses response without assistance",()=>expect(run({assistance:0},input,10).rack).toBeLessThan(run({},input,10).rack));
 it("introduces backlash",()=>expect(run({backlash:1}).rack).toBeLessThan(.2));
 it("adds left toe",()=>expect(run({leftToe:4}).data.left).toBeGreaterThan(run().data.left));
 it("adds right toe independently",()=>expect(run({rightToe:4}).data.right).toBeLessThan(run().data.right));
 it("returns to centre",()=>{const s=run();for(let j=0;j<120;j++)stepSteering(s,settings,{target:0,left:0,right:0,speed:20},1/120);expect(Math.abs(s.rack)).toBeLessThan(.001);});
 it("limits angle",()=>expect(Math.abs(run({maxAngle:10}).rack)).toBeLessThanOrEqual(10*Math.PI/180));
 it("wears only with secondary damage",()=>{const s=createSteeringState();stepSteering(s,{...settings,rackCondition:.3},input,.1,60,true);expect(s.wear).toBeGreaterThan(0);expect(run({rackCondition:.3}).wear).toBe(0);});
});
