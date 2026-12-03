// src/store/useMechanicStore.js

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createMechanicDefaults } from "../mechanics/mechanicDefaults";
import { WHEEL_IDS } from "../vehicle/vehicleConfig";

const useMechanicStore = create(
  persist(
    (set) => ({
      mechanics: createMechanicDefaults(),

      setParameter: (category, parameter, value, wheel = null) =>
        set((state) => {
          const current = state.mechanics[category];

          if (!current) return state;

          let updated;

          if (wheel === "all") {
            updated = Object.fromEntries(
              WHEEL_IDS.map((id) => [
                id,
                { ...current[id], [parameter]: value },
              ])
            );
          } else if (wheel) {
            updated = {
              ...current,
              [wheel]: { ...current[wheel], [parameter]: value },
            };
          } else {
            updated = { ...current, [parameter]: value };
          }

          return {
            mechanics: {
              ...state.mechanics,
              [category]: updated,
            },
          };
        }),

      resetCategory: (category) =>
        set((state) => ({
          mechanics: {
            ...state.mechanics,
            [category]: createMechanicDefaults()[category],
          },
        })),

      resetAll: () => set({
        mechanics: createMechanicDefaults(),
      }),
    }),
    {
      name: "mechanic-lab-mechanics",
      version: 1,
      partialize: (state) => ({
        mechanics: state.mechanics,
      }),
    }
  )
);

export default useMechanicStore;