// src/components/Toolbar.jsx
import { useState } from "react";

import {
  CarFront, SlidersHorizontal, Pause, Play,
  Settings, Volume2, VolumeX, Box,
  RotateCcw, Camera,
} from "lucide-react";

import useSettingsStore from "../store/useSettingsStore";
import useInputStore from "../store/useInputStore";

function ToolbarButton({ icon: Icon, title, active = false, onClick }) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded p-2 transition-colors ${
        active
          ? "bg-yellow-500/10 text-yellow-400"
          : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
      }`}
    >
      <Icon size={18} />
    </button>
  );
}

function Toggle({ label, setting }) {
  const checked = useSettingsStore((state) => state[setting]);
  const toggle = useSettingsStore((state) => state.toggleSetting);

  return (
    <label className="flex items-center justify-between gap-4 text-sm text-zinc-300">
      <span>{label}</span>

      <input
        type="checkbox"
        checked={checked}
        onChange={() => toggle(setting)}
        className="accent-yellow-500"
      />
    </label>
  );
}

function SettingsPanel() {
  const mode = useSettingsStore((state) => state.transmissionMode);
  const cameraMode = useSettingsStore((state) => state.cameraMode);

  const setSetting = useSettingsStore((state) => state.setSetting);
  const resetSettings = useSettingsStore((state) => state.resetSettings);

  return (
    <div className="absolute right-3 top-14 z-30 w-72 space-y-4 rounded-lg border border-zinc-700 bg-zinc-900 p-4 shadow-xl">
      <h3 className="text-sm font-semibold">Simulation settings</h3>

      <div className="space-y-2">
        <label className="text-xs text-zinc-400">Transmission</label>

        <select
          value={mode}
          onChange={(event) => setSetting("transmissionMode", event.target.value)}
          className="w-full rounded border border-zinc-700 bg-zinc-800 p-2 text-sm"
        >
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>

        <p className="text-[10px] text-zinc-500">
          Full transmission simulation will be added later.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-zinc-400">Camera</label>

        <select
          value={cameraMode}
          onChange={(event) => setSetting("cameraMode", event.target.value)}
          className="w-full rounded border border-zinc-700 bg-zinc-800 p-2 text-sm"
        >
          <option value="follow">Follow camera</option>
          <option value="orbit">Orbit inspection</option>
        </select>
      </div>

      <div className="space-y-3 border-t border-zinc-800 pt-3">
        <Toggle label="Show dashboard" setting="showDashboard" />
        <Toggle label="Show colliders" setting="showColliders" />
        <Toggle label="Show suspension rays" setting="showSuspensionRays" />
        <Toggle label="Show suspension forces" setting="showForceVectors" />
        <Toggle label="Secondary damage" setting="secondaryDamage" />
      </div>

      <button
        onClick={resetSettings}
        className="w-full rounded border border-zinc-700 p-2 text-xs text-zinc-400 hover:bg-zinc-800"
      >
        Reset preferences
      </button>
    </div>
  );
}

export default function Toolbar() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const paused = useSettingsStore((state) => state.paused);
  const showLab = useSettingsStore((state) => state.showMechanicLab);
  const debug = useSettingsStore((state) => state.showColliders);
  const audio = useSettingsStore((state) => state.audioEnabled);
  const cameraMode = useSettingsStore((state) => state.cameraMode);

  const toggle = useSettingsStore((state) => state.toggleSetting);
  const setSetting = useSettingsStore((state) => state.setSetting);

  const requestReset = useInputStore((state) => state.requestReset);

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4">
      <div className="flex items-center gap-3">
        <CarFront size={24} className="text-yellow-400" />

        <div>
          <h1 className="text-sm font-bold tracking-wide">MechanicLab</h1>
          <p className="text-[10px] text-zinc-500">Automotive simulation sandbox</p>
        </div>
      </div>

      <div className="hidden text-xs text-zinc-500 md:block">
        2.0L Petrol Sedan · FWD
      </div>

      <div className="flex items-center gap-1">
        <ToolbarButton
          icon={SlidersHorizontal}
          title="Toggle MechanicLab"
          active={showLab}
          onClick={() => toggle("showMechanicLab")}
        />

        <ToolbarButton
          icon={RotateCcw}
          title="Reset vehicle position (R)"
          onClick={requestReset}
        />

        <ToolbarButton
          icon={Camera}
          title="Switch camera (C)"
          active={cameraMode === "orbit"}
          onClick={() => setSetting("cameraMode", cameraMode === "follow" ? "orbit" : "follow")}
        />

        <ToolbarButton
          icon={paused ? Play : Pause}
          title={paused ? "Resume physics (P)" : "Pause physics (P)"}
          active={paused}
          onClick={() => toggle("paused")}
        />

        <ToolbarButton
          icon={Box}
          title="Toggle physics colliders"
          active={debug}
          onClick={() => toggle("showColliders")}
        />

        <ToolbarButton
          icon={audio ? Volume2 : VolumeX}
          title="Toggle audio preference"
          active={audio}
          onClick={() => toggle("audioEnabled")}
        />

        <ToolbarButton
          icon={Settings}
          title="Simulation settings"
          active={settingsOpen}
          onClick={() => setSettingsOpen(!settingsOpen)}
        />
      </div>

      {settingsOpen && <SettingsPanel />}
    </header>
  );
}