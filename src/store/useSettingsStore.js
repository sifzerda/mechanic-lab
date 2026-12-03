// src/store/useSettingsStore.js

import { create } from "zustand";
import { persist } from "zustand/middleware";

const defaults = {
  transmissionMode: "automatic",
  cameraMode: "follow",
  secondaryDamage: false,
  audioEnabled: true,
  audioVolume: 0.5,
  simulationSpeed: 1,
  showColliders: false,
  showSuspensionRays: false,
  showForceVectors: false,
  showDashboard: true,
  showMechanicLab: true,
};

const useSettingsStore = create(
  persist(
    (set) => ({
      ...defaults,

      paused: false,

      setSetting: (name, value) => set({ [name]: value }),

      toggleSetting: (name) =>
        set((state) => ({ [name]: !state[name] })),

      resetSettings: () => set({ ...defaults, paused: false }),
    }),
    {
      name: "mechanic-lab-settings",
      version: 1,

      partialize: (state) =>
        Object.fromEntries(
          Object.keys(defaults).map((key) => [key, state[key]])
        ),
    }
  )
);

export default useSettingsStore;