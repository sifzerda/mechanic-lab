import { createDamageState, stepDamage } from "../src/mechanics/secondaryDamage.js";
import { test, expect } from "vitest";
test("disabled damage does not accumulate",()=>expect(stepDamage(createDamageState(),{running:true,temperature:200},10,60,false).engine).toBe(0));
test("heat damages running engine and cooling",()=>{const d=stepDamage(createDamageState(),{running:true,temperature:200},10,1,true);expect(d.engine).toBeGreaterThan(0);expect(d.cooling).toBeGreaterThan(0);});
test("healthy engine avoids cascading damage",()=>expect(stepDamage(createDamageState(),{running:true,temperature:90},10,60,true).engine).toBe(0));
test("damage persists after disabling",()=>{const s=createDamageState();stepDamage(s,{running:true,temperature:200},10,1,true);const old=s.engine;expect(stepDamage(s,{running:true,temperature:200},10,1,false).engine).toBe(old);});
