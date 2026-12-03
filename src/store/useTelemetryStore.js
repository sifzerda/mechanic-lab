// src/store/useTelemetryStore.js

import { create } from "zustand";

const createTelemetry = () => ({
  speed: 0,
  rpm: 0,
  gear: 0,
  throttle: 0,
  brake: 0,
  engineRunning: false,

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
});

const useTelemetryStore = create((set) => ({
  ...createTelemetry(),

  updateTelemetry: (values) => set(values),

  resetTelemetry: () => set(createTelemetry()),
}));

export default useTelemetryStore;