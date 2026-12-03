// Live conditions are intentionally independent of persisted configuration.
import { VEHICLE_CONFIG, WHEEL_IDS } from "../vehicle/vehicleConfig.js";

export const RUNTIME_INTERVAL = 0.1;
export const SIMULATION_SPEEDS = [1, 5, 10, 30, 60];

// Illustrative educational rates at 100% severity, per simulated second.
export const LOSS_RATES = Object.freeze({
  fuel: 0.001, oil: 0.003, coolant: 0.005,
  brakeFluid: 0.004, transmissionFluid: 0.003,
  batteryCharge: 0.0002, tyrePressure: 0.25,
});

const LEVELS = {
  fuel: ["fuel", "initialFuel", "fuelLeak"],
  oil: ["lubrication", "initialOil", "oilLeak"],
  coolant: ["cooling", "initialCoolant", "coolantLeak"],
  brakeFluid: ["hydraulics", "initialBrakeFluid", "brakeFluidLeak"],
  transmissionFluid: ["transmission", null, "fluidLeak"],
  batteryCharge: ["battery", "initialCharge", "parasiticDrain"],
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const initialLevel = (mechanics, category, parameter) => parameter ? clamp(mechanics[category][parameter], 0, 1) : 1;
const pressure = (mechanics, id) => clamp(mechanics.tyres[id].initialPressure, 0, 50);

export function createRuntimeState(mechanics) {
  return {
    elapsed: 0,
    levels: Object.fromEntries(Object.entries(LEVELS).map(([key, [category, parameter]]) => [key, initialLevel(mechanics, category, parameter)])),
    tyrePressures: Object.fromEntries(WHEEL_IDS.map((id) => [id, pressure(mechanics, id)])),
  };
}

export function advanceRuntime(state, mechanics, dt, electricalManaged = false) {
  if (!Number.isFinite(dt) || dt <= 0) return false;
  state.elapsed += dt;
  let changed = false;

  for (const [key, [category, , fault]] of Object.entries(LEVELS)) {
    if (electricalManaged && key === "batteryCharge") continue;
    const severity = clamp(mechanics[category][fault], 0, 1);
    if (!severity || state.levels[key] <= 0) continue;
    state.levels[key] = Math.max(0, state.levels[key] - LOSS_RATES[key] * severity * dt);
    changed = true;
  }

  for (const id of WHEEL_IDS) {
    const severity = clamp(mechanics.tyres[id].puncture, 0, 1);
    if (!severity || state.tyrePressures[id] <= 0) continue;
    state.tyrePressures[id] = Math.max(0, state.tyrePressures[id] - LOSS_RATES.tyrePressure * severity * dt);
    changed = true;
  }
  return changed;
}

export function getRuntimeWarnings(state) {
  const warnings = [];
  for (const id of WHEEL_IDS) {
    const psi = state.tyrePressures[id];
    if (psi < 27) warnings.push({ id: `tyre-${id}`, label: `${id}: ${psi.toFixed(1)} PSI — low tyre pressure` });
    else if (psi > 42) warnings.push({ id: `tyre-${id}`, label: `${id}: ${psi.toFixed(1)} PSI — high tyre pressure` });
  }
  const labels = { fuel: "Fuel", oil: "Engine oil", coolant: "Coolant", brakeFluid: "Brake fluid", transmissionFluid: "Transmission fluid", batteryCharge: "Battery charge" };
  for (const [key, label] of Object.entries(labels)) {
    if (state.levels[key] < 0.25) warnings.push({ id: key, label: `${label}: ${Math.round(state.levels[key] * 100)}% remaining` });
  }
  return warnings;
}

export class MechanicalRuntime {
  constructor(storeState) {
    this.mechanics = storeState.mechanics;
    this.resetEpochs = storeState.resetEpochs;
    this.state = createRuntimeState(this.mechanics);
    this.pendingTime = 0;
    this.pendingRealTime = 0;
    this.effective = null;
  }

  sync({ mechanics, resetEpochs }) {
    if (this.mechanics === mechanics && this.resetEpochs === resetEpochs) return false;
    this.flush();
    const previous = this.mechanics;
    const epochs = this.resetEpochs;
    const reset = (scope) => (resetEpochs?.[scope] ?? 0) !== (epochs?.[scope] ?? 0);

    if (reset("all")) {
      this.state = createRuntimeState(mechanics);
      this.pendingTime = 0;
      this.pendingRealTime = 0;
    } else {
      for (const [key, [category, parameter]] of Object.entries(LEVELS)) {
        if (reset(category) || (parameter && previous[category][parameter] !== mechanics[category][parameter])) {
          this.state.levels[key] = initialLevel(mechanics, category, parameter);
        }
      }
      for (const id of WHEEL_IDS) {
        if (reset("tyres") || reset(`tyres:${id}`) || previous.tyres[id].initialPressure !== mechanics.tyres[id].initialPressure) {
          this.state.tyrePressures[id] = pressure(mechanics, id);
        }
      }
    }
    this.mechanics = mechanics;
    this.resetEpochs = resetEpochs;
    this.effective = null;
    return true;
  }

  step(dt, speed = 1) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const scale = SIMULATION_SPEEDS.includes(speed) ? speed : 1;
    // Accumulate scaled mechanical time; never change the physics timestep.
    this.pendingTime += dt * scale;
    this.pendingRealTime += dt;
    if (this.pendingRealTime + 1e-9 >= RUNTIME_INTERVAL) this.flush();
  }

  flush() {
    if (this.pendingTime <= 0) return;
    const previousBrake = this.state.levels.brakeFluid;
    const previousPressures = { ...this.state.tyrePressures };
    advanceRuntime(this.state, this.mechanics, this.pendingTime, this.electricalManaged);
    this.pendingTime = 0;
    this.pendingRealTime = 0;
    if (previousBrake !== this.state.levels.brakeFluid || WHEEL_IDS.some((id) => previousPressures[id] !== this.state.tyrePressures[id])) {
      this.effective = null;
    }
  }

  getEffectiveMechanics() {
    if (this.effective) return this.effective;
    // Adapt live conditions to the existing Stage 3 vehicle controller.
    // No persisted configuration is mutated.
    const mechanics = this.mechanics;
    let tyres = mechanics.tyres;
    for (const id of WHEEL_IDS) {
      const psi = this.state.tyrePressures[id];
      if (psi === mechanics.tyres[id].initialPressure) continue;
      if (tyres === mechanics.tyres) tyres = { ...tyres };
      tyres[id] = { ...mechanics.tyres[id], initialPressure: psi };
    }
    const fluid = this.state.levels.brakeFluid;
    const hydraulics = fluid === mechanics.hydraulics.initialBrakeFluid
      ? mechanics.hydraulics
      : { ...mechanics.hydraulics, initialBrakeFluid: fluid };
    this.effective = tyres === mechanics.tyres && hydraulics === mechanics.hydraulics
      ? mechanics
      : { ...mechanics, tyres, hydraulics };
    return this.effective;
  }

  snapshot() {
    const { elapsed, levels, tyrePressures } = this.state;
    return {
      mechanicalRuntime: { elapsed, levels: { ...levels }, tyrePressures: { ...tyrePressures } },
      fuelLevel: levels.fuel * 100,
      oilLevel: levels.oil * 100,
      coolantLevel: levels.coolant * 100,
      brakeFluidLevel: levels.brakeFluid * 100,
      transmissionFluidLevel: levels.transmissionFluid * 100,
      batteryCharge: levels.batteryCharge * 100,
      // Simplified unloaded-voltage estimate, not a starter/charging model.
      batteryVoltage: 11.8 + (VEHICLE_CONFIG.battery.voltage - 11.8) * levels.batteryCharge,
      tyrePressures: { ...tyrePressures },
      warnings: getRuntimeWarnings(this.state),
    };
  }
}
