// src/store/useTelemetryStore.js
import { create } from "zustand";

function createWheelTelemetry() {
  return {
    contact: false,
    suspensionLength: 0.3,
    compression: 0,
    load: 0,
    longitudinalForce: 0,
    lateralForce: 0,
    steering: 0,
  };
}

function createTelemetry() {
  return {
    speed: 0,
    rpm: 0,
    gear: 0,
    throttle: 0,
    brake: 0,
    engineRunning: false,

    mass: 1400,
    frontLoadPercent: 0,
    rearLoadPercent: 0,

    wheelData: Array.from(
      { length: 4 }, createWheelTelemetry
    ),

    engineTemperature: 20,
    batteryVoltage: 12.6,
    batteryCharge: 100,
    oilPressure: 0,

    fuelLevel: 100,
    oilLevel: 100,
    coolantLevel: 100,
    brakeFluidLevel: 100,

    tyrePressures: {
      FL: 34,
      FR: 34,
      RL: 34,
      RR: 34,
    },

    warnings: [],
  };
}

const useTelemetryStore = create((set) => ({
  ...createTelemetry(),
  updateTelemetry: (values) => set(values),
  resetTelemetry: () => set(createTelemetry()),
}));

export default useTelemetryStore;