import { describe, it, expect } from "vitest";
import { effectSignals } from "../src/vehicle/effectSignals.js";
describe("effect signals", () => {
  it("silences stopped engines", () => expect(effectSignals({}).engineGain).toBe(0));
  it("maps four-cylinder firing frequency", () => expect(effectSignals({rpm:3000,engineRunning:true}).frequency).toBe(100));
  it("bounds steam", () => expect(effectSignals({engineRunning:true,engineTemperature:300}).steam).toBe(1));
  it("requires electrical supply for lights", () => expect(effectSignals({batteryVoltage:0},true).headlights).toBe(false));
});
