// src/store/useSettingsStore.js

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DYNAMICS_CONFIG } from "../vehicle/dynamicsConfig";

const defaults = {
  transmissionMode: "automatic",

  cameraMode: "follow",
  cameraDistance: DYNAMICS_CONFIG.camera.distance,
  cameraHeight: DYNAMICS_CONFIG.camera.height,
  cameraSmoothing: DYNAMICS_CONFIG.camera.smoothing,
  cameraLookAhead: DYNAMICS_CONFIG.camera.lookAhead,

  secondaryDamage: false,

  audioEnabled: true,
  audioVolume: 0.5,

  simulationSpeed: 1,

  showColliders: false,
  showSuspensionRays: false,
  showForceVectors: false,

  showDashboard: true,
  showMechanicLab: true,
  showWheelTelemetry: false,
};

const useSettingsStore = create(
  persist(
    (set) => ({
      ...defaults,

      paused: false,

      setSetting: (name, value) => set({ [name]: value }),

      toggleSetting: (name) =>
        set((state) => ({ [name]: !state[name] })),

      resetSettings: () => set({
        ...defaults,
        paused: false,
      }),
    }),
    {
      name: "mechanic-lab-settings",
      version: 2,

      migrate: (persisted) => persisted,

      partialize: (state) =>
        Object.fromEntries(
          Object.keys(defaults).map((key) => [key, state[key]])
        ),
    }
  )
);

export default useSettingsStore;