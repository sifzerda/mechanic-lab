import { it, expect } from "vitest";
import { GUIDES, appendSample } from "../src/lab/diagnosticGuides.js";
it("keeps history bounded",()=>expect(appendSample([1,2,3],4,3)).toEqual([2,3,4]));
it("does not mutate history",()=>{const s=[1];appendSample(s,2);expect(s).toEqual([1]);});
it("covers core systems",()=>expect(Object.keys(GUIDES)).toHaveLength(16));
