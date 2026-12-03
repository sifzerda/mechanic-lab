import { create } from "zustand";
const defaults = { forward: false, backward: false, left: false, right: false, handbrake: false, clutch: false, startHeld: false };
const useInputStore = create(set => ({
  ...defaults, ignitionOn: false, headlights: false, accessories: false,
  toggleElectrical: name => set(state => ({ [name]: !state[name] })),
  resetRequest: 0, shiftRequest: 0, shiftDirection: 0, neutral: false,
  setInput: (name, value) => set({ [name]: value }),
  clearInputs: () => set({ ...defaults }),
  requestReset: () => set(state => ({ resetRequest: state.resetRequest + 1 })),
  requestShift: (direction, neutral = false) => set(state => ({ shiftRequest: state.shiftRequest + 1, shiftDirection: direction, neutral })),
}));
export default useInputStore;
