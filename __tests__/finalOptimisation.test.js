import { it, expect } from "vitest";
import { uniqueWarnings } from "../src/store/telemetryWarnings.js";
import { appendSample } from "../src/lab/diagnosticGuides.js";
it("deduplicates warning ids in order",()=>expect(uniqueWarnings([{id:"a"},{id:"a"},{id:"b"}])).toEqual([{id:"a"},{id:"b"}]));
it("handles a single-sample history",()=>expect(appendSample([1,2],3,1)).toEqual([3]));
