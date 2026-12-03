import { describe, it, expect } from "vitest";
import { createMechanicDefaults } from "../src/mechanics/extendedMechanicDefaults.js";
import { MechanicalRuntime, LOSS_RATES, createRuntimeState, advanceRuntime } from "../src/mechanics/mechanicalRuntime.js";
import { FAULT_PRESETS, getCategoryChanges, getSelectionValue, getParameterStatus } from "../src/lab/faultPresets.js";
import { MECHANIC_CATEGORIES as BASE_CATEGORIES } from "../src/lab/mechanicDefinitions.js";
import { SUSPENSION_PARAMETERS } from "../src/lab/suspensionDefinition.js";
import { STEERING_PARAMETERS } from "../src/lab/steeringDefinition.js";
import { HYDRAULIC_PARAMETERS } from "../src/lab/brakeDefinition.js";
import useMechanicStore from "../src/store/useMechanicStore.js";

const EXTRA_PARAMETERS = {
  suspension: SUSPENSION_PARAMETERS,
  steering: STEERING_PARAMETERS,
  hydraulics: HYDRAULIC_PARAMETERS,
};

const MECHANIC_CATEGORIES = BASE_CATEGORIES.map((category) => ({
  ...category,
  parameters: [...category.parameters, ...(EXTRA_PARAMETERS[category.id] ?? [])],
}));

const setup = (mutate = () => { }) => {
  const mechanics = createMechanicDefaults();
  mutate(mechanics);
  const store = { mechanics, resetEpochs: {} };
  return { store, runtime: new MechanicalRuntime(store) };
};

function tick(runtime, seconds, speed = 1) {
  for (let i = 0; i < Math.round(seconds * 120); i++) runtime.step(1 / 120, speed);
}

describe("Mechanical runtime", () => {
  it("starts at configured levels and pressures", () => {
    const { runtime } = setup((m) => { m.fuel.initialFuel = 0.4; m.tyres.FL.initialPressure = 20; });
    expect(runtime.snapshot().fuelLevel).toBe(40);
    expect(runtime.snapshot().tyrePressures.FL).toBe(20);
  });
  it("does not consume fluids without a configured fault", () => {
    const { runtime } = setup();
    tick(runtime, 10, 60);
    expect(runtime.snapshot().fuelLevel).toBe(100);
    expect(runtime.snapshot().batteryCharge).toBe(100);
    expect(runtime.snapshot().mechanicalRuntime.elapsed).toBeCloseTo(600);
  });
  it("scales leak rates by mechanical time without changing physics dt", () => {
    const { runtime } = setup((m) => { m.cooling.coolantLeak = 0.5; });
    tick(runtime, 1, 10);
    expect(runtime.state.levels.coolant).toBeCloseTo(1 - LOSS_RATES.coolant * 0.5 * 10);
  });
  it("clamps fluid levels and pressure at zero", () => {
    const { store } = setup((m) => { m.cooling.coolantLeak = 1; m.tyres.FL.puncture = 1; });
    const state = createRuntimeState(store.mechanics);
    advanceRuntime(state, store.mechanics, 10000);
    expect(state.levels.coolant).toBe(0);
    expect(state.tyrePressures.FL).toBe(0);
    expect(state.tyrePressures.FR).toBe(34);
  });
  it("adapts tyre pressure to existing physics without mutating settings", () => {
    const { runtime, store } = setup((m) => { m.tyres.FL.puncture = 1; });
    tick(runtime, 4, 10);
    expect(runtime.getEffectiveMechanics().tyres.FL.initialPressure).toBeCloseTo(24);
    expect(store.mechanics.tyres.FL.initialPressure).toBe(34);
    expect(runtime.getEffectiveMechanics().tyres.FR).toBe(store.mechanics.tyres.FR);
  });
  it("adapts brake fluid to the controller", () => {
    const { runtime, store } = setup((m) => { m.hydraulics.brakeFluidLeak = 1; });
    tick(runtime, 10, 10);
    expect(runtime.getEffectiveMechanics().hydraulics.initialBrakeFluid).toBeCloseTo(0.6);
    expect(store.mechanics.hydraulics.initialBrakeFluid).toBe(1);
  });
  it("caches unchanged effective mechanics", () => {
    const { runtime } = setup();
    const first = runtime.getEffectiveMechanics();
    tick(runtime, 1);
    expect(runtime.getEffectiveMechanics()).toBe(first);
  });
  it("stopping a leak does not restore lost fluid", () => {
    const { runtime, store } = setup((m) => { m.fuel.fuelLeak = 1; });
    tick(runtime, 10, 10);
    const remaining = runtime.state.levels.fuel;
    runtime.sync({ ...store, mechanics: { ...store.mechanics, fuel: { ...store.mechanics.fuel, fuelLeak: 0 } } });
    tick(runtime, 10, 10);
    expect(runtime.state.levels.fuel).toBeCloseTo(remaining);
  });
  it("changing a starting level sets the live condition", () => {
    const { runtime, store } = setup();
    runtime.sync({ ...store, mechanics: { ...store.mechanics, fuel: { ...store.mechanics.fuel, initialFuel: 0.25 } } });
    expect(runtime.state.levels.fuel).toBe(0.25);
  });
  it("unrelated settings preserve depleted fluid", () => {
    const { runtime, store } = setup((m) => { m.lubrication.oilLeak = 1; });
    tick(runtime, 10);
    const remaining = runtime.state.levels.oil;
    runtime.sync({ ...store, mechanics: { ...store.mechanics, engine: { ...store.mechanics.engine, compression: 0.5 } } });
    expect(runtime.state.levels.oil).toBeCloseTo(remaining);
  });
  it("category reset restores that live condition only", () => {
    const { runtime, store } = setup((m) => { m.cooling.coolantLeak = 1; m.fuel.fuelLeak = 1; });
    tick(runtime, 10);
    const fuel = runtime.state.levels.fuel;
    runtime.sync({ mechanics: { ...store.mechanics, cooling: createMechanicDefaults().cooling }, resetEpochs: { cooling: 1 } });
    expect(runtime.state.levels.coolant).toBe(1);
    expect(runtime.state.levels.fuel).toBeCloseTo(fuel);
  });
  it("wheel reset restores only the selected tyre", () => {
    const { runtime, store } = setup((m) => { m.tyres.FL.puncture = 1; m.tyres.FR.puncture = 1; });
    tick(runtime, 10);
    const right = runtime.state.tyrePressures.FR;
    runtime.sync({ mechanics: { ...store.mechanics, tyres: { ...store.mechanics.tyres, FL: createMechanicDefaults().tyres.FL } }, resetEpochs: { "tyres:FL": 1 } });
    expect(runtime.state.tyrePressures.FL).toBe(34);
    expect(runtime.state.tyrePressures.FR).toBeCloseTo(right);
  });
  it("global reset clears all live conditions and mechanical elapsed time", () => {
    const { runtime } = setup((m) => { m.fuel.fuelLeak = 1; });
    tick(runtime, 10);
    runtime.sync({ mechanics: createMechanicDefaults(), resetEpochs: { all: 1 } });
    expect(runtime.state.levels.fuel).toBe(1);
    expect(runtime.state.elapsed).toBe(0);
  });
  it("reports warnings from depleted live conditions", () => {
    const { runtime } = setup((m) => { m.battery.initialCharge = 0; m.tyres.FL.initialPressure = 10; });
    expect(runtime.snapshot().warnings.map((w) => w.id)).toEqual(expect.arrayContaining(["batteryCharge", "tyre-FL"]));
  });
  it("ignores invalid time deltas", () => {
    const { runtime } = setup();
    runtime.step(-1, 60);
    runtime.step(NaN, 60);
    expect(runtime.state.elapsed).toBe(0);
  });
});

describe("Fault presets and indicators", () => {
  it("all presets target existing mechanical parameters", () => {
    const defaults = createMechanicDefaults();
    for (const [id, presets] of Object.entries(FAULT_PRESETS)) {
      const category = MECHANIC_CATEGORIES.find((c) => c.id === id);
      expect(category).toBeDefined();
      const baseline = category.perWheel ? defaults[id].FL : defaults[id];
      for (const preset of presets) for (const [key, value] of Object.entries(preset.values)) {
        expect(Object.hasOwn(baseline, key), `Invalid fault preset parameter: ${id}.${key}`).toBe(true);
        const definition = category.parameters.find((p) => p.id === key);
        expect(definition).toBeDefined();
        expect(value).toBeGreaterThanOrEqual(definition.min);
        expect(value).toBeLessThanOrEqual(definition.max);
      }
    }
  });
  it("distinguishes ordinary modifications from configured faults", () => {
    const defaults = createMechanicDefaults();
    const category = MECHANIC_CATEGORIES.find((c) => c.id === "engine");
    const values = { ...defaults.engine, torqueMultiplier: 1.5, compression: 0.5 };
    const changes = getCategoryChanges(category, defaults.engine, values);
    expect(changes).toHaveLength(2);
    expect(changes.filter((c) => c.fault).map((c) => c.definition.id)).toEqual(["compression"]);
  });
  it("reports mixed wheel values", () => {
    const { tyres } = createMechanicDefaults();
    tyres.FL.initialPressure = 10;
    expect(getSelectionValue(tyres, "initialPressure", "all")).toBeNull();
    expect(getSelectionValue(tyres, "initialPressure", "FL")).toBe(10);
  });
  it("distinguishes runtime-only and pending settings", () => {
    expect(getParameterStatus("tyres", "puncture")).toBe("live");
    expect(getParameterStatus("cooling", "initialCoolant")).toBe("runtime");
    expect(getParameterStatus("battery", "starterEfficiency")).toBe("live");
  });
  it("applies presets atomically to a single wheel without modifying other settings", () => {
    useMechanicStore.getState().resetAll();
    useMechanicStore.getState().setParameters("tyres", { initialPressure: 5, puncture: 1 }, "FL");
    const { mechanics } = useMechanicStore.getState();
    expect(mechanics.tyres.FL.initialPressure).toBe(5);
    expect(mechanics.tyres.FL.puncture).toBe(1);
    expect(mechanics.tyres.FR.initialPressure).toBe(34);
    expect(mechanics.tyres.FL.tread).toBe(1);
  });
  it("applies all-wheel presets and resets one wheel", () => {
    useMechanicStore.getState().resetAll();
    useMechanicStore.getState().setParameters("tyres", { puncture: 1 }, "all");
    useMechanicStore.getState().resetWheel("tyres", "FR");
    const { mechanics, resetEpochs } = useMechanicStore.getState();
    expect(mechanics.tyres.FL.puncture).toBe(1);
    expect(mechanics.tyres.FR.puncture).toBe(0);
    expect(resetEpochs["tyres:FR"]).toBeGreaterThan(0);
  });
});

describe("Electrical runtime ownership", () => {
  it("does not apply legacy parasitic drain when electrical simulation owns battery charge", () => {
    const { runtime } = setup(m => { m.battery.parasiticDrain = 1; m.fuel.fuelLeak = 1; });
    runtime.electricalManaged = true;
    tick(runtime, 10);
    expect(runtime.state.levels.batteryCharge).toBe(1);
    expect(runtime.state.levels.fuel).toBeLessThan(1);
  });
});
