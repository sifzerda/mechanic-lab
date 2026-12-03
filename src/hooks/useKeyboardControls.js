// src/hooks/useKeyboardControls.js

import { useEffect } from "react";
import useInputStore from "../store/useInputStore";
import useSettingsStore from "../store/useSettingsStore";

const KEY_MAP = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "backward",
  ArrowDown: "backward",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "handbrake",
};

function isEditableTarget(target) {
  return target instanceof HTMLElement &&
    (target.matches("input, textarea, select, button") || target.isContentEditable);
}

export default function useKeyboardControls() {
  useEffect(() => {
    const pressed = new Set();

    function syncInputs() {
      const { setInput } = useInputStore.getState();

      for (const action of new Set(Object.values(KEY_MAP))) {
        const active = [...pressed].some((code) => KEY_MAP[code] === action);
        setInput(action, active);
      }
    }

    function clearInputs() {
      pressed.clear();
      useInputStore.getState().clearInputs();
    }

    function handleKeyDown(event) {
      if (isEditableTarget(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const action = KEY_MAP[event.code];

      if (action) {
        event.preventDefault();

        if (!pressed.has(event.code)) {
          pressed.add(event.code);
          syncInputs();
        }

        return;
      }

      if (event.repeat) return;

      const settings = useSettingsStore.getState();

      switch (event.code) {
        case "KeyR":
          useInputStore.getState().requestReset();
          break;

        case "KeyC":
          settings.setSetting("cameraMode", settings.cameraMode === "follow" ? "orbit" : "follow");
          break;

        case "KeyP":
          settings.toggleSetting("paused");
          break;
      }
    }

    function handleKeyUp(event) {
      if (pressed.delete(event.code)) syncInputs();
    }

    function handleVisibilityChange() {
      if (document.hidden) clearInputs();
    }

    function handleFocusIn(event) {
      if (isEditableTarget(event.target)) clearInputs();
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearInputs);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", clearInputs);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("focusin", handleFocusIn);

      clearInputs();
    };
  }, []);
}