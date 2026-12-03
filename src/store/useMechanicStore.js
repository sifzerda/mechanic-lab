import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createMechanicDefaults } from "../mechanics/extendedMechanicDefaults.js";
import { WHEEL_IDS } from "../vehicle/vehicleConfig.js";

const DEFAULTS = createMechanicDefaults();

function mergeDefaults(defaults, saved) {
  return Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
    const previous = saved?.[key];
    if (value !== null && typeof value === "object") return [key, mergeDefaults(value, previous)];
    return [key, typeof previous === typeof value && Number.isFinite(previous) ? previous : value];
  }));
}

function applyParameters(mechanics, category, parameters, wheel = null) {
  const current = mechanics[category];
  const defaults = DEFAULTS[category];
  if (!current || !defaults) return mechanics;
  const perWheel = WHEEL_IDS.every((id) => Object.hasOwn(defaults, id));
  const target = perWheel ? defaults.FL : defaults;
  const valid = Object.fromEntries(Object.entries(parameters).filter(([key, value]) => Object.hasOwn(target, key) && Number.isFinite(value)));
  if (!Object.keys(valid).length) return mechanics;

  let updated;
  if (perWheel && wheel === "all") {
    updated = Object.fromEntries(WHEEL_IDS.map((id) => [id, { ...current[id], ...valid }]));
  } else if (perWheel && WHEEL_IDS.includes(wheel)) {
    updated = { ...current, [wheel]: { ...current[wheel], ...valid } };
  } else if (!perWheel && wheel == null) {
    updated = { ...current, ...valid };
  } else return mechanics;

  return { ...mechanics, [category]: updated };
}

const bump = (epochs, key) => ({ ...epochs, [key]: (epochs[key] ?? 0) + 1 });

const useMechanicStore = create(persist((set) => ({
  mechanics: createMechanicDefaults(),
  resetEpochs: {},

  setParameter: (category, parameter, value, wheel = null) => set((state) => ({
    mechanics: applyParameters(state.mechanics, category, { [parameter]: value }, wheel),
  })),

  setParameters: (category, parameters, wheel = null) => set((state) => ({
    mechanics: applyParameters(state.mechanics, category, parameters, wheel),
  })),

  resetWheel: (category, wheel) => set((state) => {
    if (!WHEEL_IDS.includes(wheel) || !DEFAULTS[category]?.[wheel]) return state;
    return {
      mechanics: { ...state.mechanics, [category]: { ...state.mechanics[category], [wheel]: { ...DEFAULTS[category][wheel] } } },
      resetEpochs: bump(state.resetEpochs, `${category}:${wheel}`),
    };
  }),

  resetCategory: (category) => set((state) => {
    if (!Object.hasOwn(DEFAULTS, category)) return state;
    return {
      mechanics: { ...state.mechanics, [category]: createMechanicDefaults()[category] },
      resetEpochs: bump(state.resetEpochs, category),
    };
  }),

  resetAll: () => set((state) => ({
    mechanics: createMechanicDefaults(),
    resetEpochs: bump(state.resetEpochs, "all"),
  })),
}), {
  name: "mechanic-lab-mechanics",
  version: 4,
  partialize: (state) => ({ mechanics: state.mechanics }),
  migrate: (persisted) => persisted,
  merge: (persisted, current) => ({ ...current, mechanics: mergeDefaults(DEFAULTS, persisted?.mechanics) }),
}));

export default useMechanicStore;
