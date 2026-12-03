// src/components/DrivingSettings.jsx

import { useState } from "react";
import { Camera, Gauge, SlidersHorizontal } from "lucide-react";

import useSettingsStore from "../store/useSettingsStore";

function SettingSlider({ name, label, min, max, step = 0.1, unit = "" }) {
  const value = useSettingsStore((state) => state[name]);
  const setSetting = useSettingsStore((state) => state.setSetting);

  return (
    <label className="block space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-zinc-400">{label}</span>

        <span className="font-mono text-yellow-400">
          {value.toFixed(1)} {unit}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => setSetting(name, Number(event.target.value))}
        className="w-full"
      />
    </label>
  );
}

export default function DrivingSettings() {
  const [open, setOpen] = useState(false);

  const showTelemetry = useSettingsStore((state) => state.showWheelTelemetry);
  const toggle = useSettingsStore((state) => state.toggleSetting);

  return (
    <div className="absolute bottom-48 left-4 z-10">
      <div className="flex gap-2">
        <button
          title="Camera settings"
          aria-label="Camera settings"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={`rounded border border-white/10 bg-zinc-950/90 p-2 ${
            open ? "text-yellow-400" : "text-zinc-400 hover:text-white"
          }`}
        >
          <Camera size={18} />
        </button>

        <button
          title="Toggle wheel telemetry"
          aria-label="Toggle wheel telemetry"
          aria-pressed={showTelemetry}
          onClick={() => toggle("showWheelTelemetry")}
          className={`rounded border border-white/10 bg-zinc-950/90 p-2 ${
            showTelemetry ? "text-yellow-400" : "text-zinc-400 hover:text-white"
          }`}
        >
          <Gauge size={18} />
        </button>
      </div>

      {open && (
        <div className="absolute bottom-12 left-0 w-64 space-y-4 rounded-lg border border-zinc-700 bg-zinc-950/95 p-4 shadow-xl">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal size={15} className="text-yellow-400" />
            Follow camera
          </div>

          <SettingSlider
            name="cameraDistance"
            label="Distance"
            min={4}
            max={18}
            unit="m"
          />

          <SettingSlider
            name="cameraHeight"
            label="Height"
            min={1.5}
            max={10}
            unit="m"
          />

          <SettingSlider
            name="cameraSmoothing"
            label="Response speed"
            min={1}
            max={15}
          />

          <SettingSlider
            name="cameraLookAhead"
            label="Look ahead"
            min={0}
            max={6}
            unit="m"
          />
        </div>
      )}
    </div>
  );
}