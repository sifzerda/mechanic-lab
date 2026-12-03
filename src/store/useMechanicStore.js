// src/store/useMechanicStore.js
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createMechanicDefaults } from "../mechanics/mechanicDefaults";
import { WHEEL_IDS } from "../vehicle/vehicleConfig";

function mergeDefaults(defaults, saved) {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => {
      const previous = saved?.[key];

      if (value !== null && typeof value === "object") {
        return [key, mergeDefaults(value, previous)];
      }

      return [key, typeof previous === typeof value ? previous : value];
    })
  );
}

const useMechanicStore = create(
  persist((set) => ({ mechanics: createMechanicDefaults(),

      setParameter: (category, parameter, value, wheel = null) =>
        set((state) => {
          const current = state.mechanics[category];

          if (!current || !Number.isFinite(value)) return state;

          let updated;

          if (wheel === "all") {
            updated = Object.fromEntries(
              WHEEL_IDS.map((id) => [
                id, { ...current[id], [parameter]: value },
              ])
            );
          } else if (wheel) {
            if (!current[wheel]) return state;

            updated = {
              ...current,
              [wheel]: { ...current[wheel], [parameter]: value },
            };
          } else {
            updated = { ...current, [parameter]: value };
          }

          return {
            mechanics: { ...state.mechanics, [category]: updated },
          };
        }),

      resetCategory: (category) => set((state) => ({
          mechanics: {
            ...state.mechanics,
            [category]: createMechanicDefaults()[category],
          },
        })),

      resetAll: () => set({ mechanics: createMechanicDefaults() }),
    }),
    {
      name: "mechanic-lab-mechanics",
      version: 2,

      partialize: (state) => ({ mechanics: state.mechanics }),
      migrate: (persisted) => persisted,

      merge: (persisted, current) => ({
        ...current,
        mechanics: mergeDefaults(createMechanicDefaults(), persisted?.mechanics),
      }),
    }
  )
);

export default useMechanicStore;