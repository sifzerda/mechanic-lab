// src/store/useInputStore.js

import { create } from "zustand";

const defaults = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  handbrake: false,
};

const useInputStore = create((set) => ({
  ...defaults,

  resetRequest: 0,

  setInput: (name, value) => set({ [name]: value }),

  clearInputs: () => set({ ...defaults }),

  requestReset: () => set((state) => ({
    resetRequest: state.resetRequest + 1,
  })),
}));

export default useInputStore;