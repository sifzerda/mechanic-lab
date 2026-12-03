// src/App.jsx
import { Keyboard, Mouse, Camera } from "lucide-react";

import Toolbar from "./components/Toolbar";
import Sandbox from "./components/Sandbox";
import Dashboard from "./components/Dashboard";

import MechanicLab from "./lab/MechanicLab";

import useSettingsStore from "./store/useSettingsStore";
import useKeyboardControls from "./hooks/useKeyboardControls";

function DrivingInstructions() {
  const cameraMode = useSettingsStore((state) => state.cameraMode);

  return (
    <div className="pointer-events-none absolute left-4 top-4 space-y-2">
      <div className="space-y-2 rounded-lg border border-white/10 bg-zinc-950/85 p-3 text-xs backdrop-blur">
        <div className="flex items-center gap-2 font-medium text-zinc-300">
          <Keyboard size={15} className="text-yellow-400" />
          Driving controls
        </div>

        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-zinc-400">
          <span className="font-mono text-zinc-200">W / S</span>
          <span>Accelerate / Brake</span>

          <span className="font-mono text-zinc-200">A / D</span>
          <span>Steer</span>

          <span className="font-mono text-zinc-200">Space</span>
          <span>Handbrake</span>

          <span className="font-mono text-zinc-200">R</span>
          <span>Reset position</span>

          <span className="font-mono text-zinc-200">C</span>
          <span>Switch camera</span>

          <span className="font-mono text-zinc-200">P</span>
          <span>Pause</span>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-400">
        {cameraMode === "orbit" ? (
          <>
            <Mouse size={14} />
            Drag to orbit · Scroll to zoom
          </>
        ) : (
          <>
            <Camera size={14} />
            Follow camera
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  useKeyboardControls();

  const showLab = useSettingsStore((state) => state.showMechanicLab);
  const showDashboard = useSettingsStore((state) => state.showDashboard);
  const paused = useSettingsStore((state) => state.paused);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-zinc-950">
      <Toolbar />

      <main className="flex min-h-0 flex-1">
        {showLab && <MechanicLab />}

        <section className="relative min-w-0 flex-1">
          <Sandbox />

          <DrivingInstructions />

          {paused && (
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded bg-yellow-500 px-4 py-1 text-xs font-bold text-zinc-950">
              PHYSICS PAUSED
            </div>
          )}

          {showDashboard && <Dashboard />}
        </section>
      </main>
    </div>
  );
}