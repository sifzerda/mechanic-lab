import { useEffect } from "react";
import useInputStore from "../store/useInputStore";
import useSettingsStore from "../store/useSettingsStore";
const KEY_MAP = { KeyW: "forward", ArrowUp: "forward", KeyS: "backward", ArrowDown: "backward", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "handbrake", ShiftLeft: "clutch", ShiftRight: "clutch", KeyK: "startHeld" };
const actions = [...new Set(Object.values(KEY_MAP))];
const editable = target => target instanceof HTMLElement && (target.matches("input, textarea, select, button") || target.isContentEditable);
export default function useKeyboardControls() {
  useEffect(() => {
    const pressed = new Set();
    const sync = () => useInputStore.setState(Object.fromEntries(actions.map(action => [action, [...pressed].some(code => KEY_MAP[code] === action)])));
    const clear = () => { pressed.clear(); useInputStore.getState().clearInputs(); };
    function down(event) {
      if (editable(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (KEY_MAP[event.code]) { event.preventDefault(); if (!pressed.has(event.code)) { pressed.add(event.code); sync(); } return; }
      if (event.repeat) return;
      const settings = useSettingsStore.getState(), input = useInputStore.getState();
      if (event.code === "KeyI") input.toggleElectrical("ignitionOn");
      if (event.code === "KeyH") input.toggleElectrical("headlights");
      if (event.code === "KeyJ") input.toggleElectrical("accessories");
      if (event.code === "KeyR") input.requestReset();
      if (event.code === "KeyC") settings.setSetting("cameraMode", settings.cameraMode === "follow" ? "orbit" : "follow");
      if (event.code === "KeyP") { settings.toggleSetting("paused"); clear(); }
      if (settings.transmissionMode === "manual" && !settings.paused) {
        if (event.code === "KeyE") input.requestShift(1);
        if (event.code === "KeyQ") input.requestShift(-1);
        if (event.code === "KeyN") input.requestShift(0, true);
      }
    }
    const up = event => { if (pressed.delete(event.code)) sync(); };
    const visibility = () => { if (document.hidden) clear(); };
    const focus = event => { if (editable(event.target)) clear(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", visibility); document.addEventListener("focusin", focus);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); document.removeEventListener("visibilitychange", visibility); document.removeEventListener("focusin", focus); clear(); };
  }, []);
}
